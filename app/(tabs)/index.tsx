import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, ActivityIndicator, Modal, TextInput, Button, Alert, TouchableOpacity, ScrollView, RefreshControl } from 'react-native';
import { Calendar } from 'react-native-calendars';
import { supabase } from '../../supabase'; 
import { Session } from '@supabase/supabase-js';
import Login from './login';

const COLORS = ['#FFB7B2', '#B2E2F2', '#B2F2BB', '#FDFD96']; 
const LABELS = ["🏫 School", "🚗 Pickup", "🩺 Doctor", "🏠 Visitation", "🎉 Special"];

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSync, setLastSync] = useState<string>('Just now');
  
  const [selectedDate, setSelectedDate] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [linkModalVisible, setLinkModalVisible] = useState(false);
  
  const [note, setNote] = useState('');
  const [events, setEvents] = useState<any>({}); 
  const [activeEventId, setActiveEventId] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState(COLORS[0]);
  const [partnerEmail, setPartnerEmail] = useState('');

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning! ☀️";
    if (hour < 18) return "Good Afternoon! 🌈";
    return "Good Evening! 🌙";
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });
    return () => subscription.unsubscribe();
  }, []);

  const fetchEvents = async () => {
    if (!session?.user?.id) return;
    const { data: profile } = await supabase.from('profiles').select('co_parent_id').eq('id', session.user.id).single();
    const partnerId = profile?.co_parent_id;

    let query = supabase.from('events').select('*');
    if (partnerId) {
      query = query.or(`user_id.eq.${session.user.id},user_id.eq.${partnerId}`);
    } else {
      query = query.eq('user_id', session.user.id);
    }

    const { data } = await query;
    if (data) {
      const formatted: any = {};
      data.forEach(item => {
        formatted[item.event_date] = { marked: true, dotColor: item.color, note: item.note, id: item.id, owner: item.user_id };
      });
      setEvents(formatted);
      setLastSync(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }
    setRefreshing(false);
  };

  useEffect(() => { if (session) fetchEvents(); }, [session]);

  const handleDayPress = (day: any) => {
    const dateString = day.dateString;
    setSelectedDate(dateString);
    const existingEvent = events[dateString];
    if (existingEvent) {
      setNote(existingEvent.note);
      setActiveEventId(existingEvent.id);
      setSelectedColor(existingEvent.dotColor || COLORS[0]);
    } else {
      setNote('');
      setActiveEventId(null);
      setSelectedColor(COLORS[0]);
    }
    setModalVisible(true);
  };

  async function saveEvent() {
    if (!note) return Alert.alert("Wait!", "Please add a note.");
    const eventData = { note, color: selectedColor, user_id: session?.user?.id, event_date: selectedDate };
    const { error } = activeEventId 
      ? await supabase.from('events').update({ note, color: selectedColor }).eq('id', activeEventId)
      : await supabase.from('events').insert([eventData]);
    if (error) Alert.alert("Oops", error.message);
    else { setModalVisible(false); fetchEvents(); }
  }

  async function deleteEvent() {
    await supabase.from('events').delete().eq('id', activeEventId);
    setModalVisible(false);
    fetchEvents();
  }

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#FFB7B2" /></View>;
  if (!session) return <Login />;

  return (
    <ScrollView style={styles.container} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => {setRefreshing(true); fetchEvents();}} tintColor="#FFB7B2" />}>
      <View style={styles.header}>
        <Text style={styles.greetingText}>{getGreeting()}</Text>
        <Text style={styles.headerText}>CoParent Tracker</Text>
        <View style={styles.syncBadge}><Text style={styles.syncText}>Last Sync: {lastSync}</Text></View>
      </View>

      <Calendar 
        onDayPress={handleDayPress} 
        markedDates={{ ...events, [selectedDate]: { selected: true, selectedColor: '#FDFD96', marked: !!events[selectedDate] } }} 
        theme={{ todayTextColor: '#FFB7B2', arrowColor: '#FFB7B2', selectedDayTextColor: '#333' }}
      />

      <Modal visible={modalVisible} animationType="fade" transparent={true}>
        <View style={styles.modalOverlay}><View style={styles.modalContent}>
          <Text style={styles.modalTitle}>{selectedDate}</Text>
          <TextInput placeholder="Enter event details..." style={styles.input} onChangeText={setNote} value={note} />
          <View style={styles.labelRow}>
            {LABELS.map(l => (
              <TouchableOpacity key={l} onPress={() => setNote(l)} style={styles.labelChip}><Text>{l}</Text></TouchableOpacity>
            ))}
          </View>
          <View style={styles.colorRow}>
            {COLORS.map(c => (
              <TouchableOpacity key={c} onPress={() => setSelectedColor(c)} style={[styles.colorCircle, { backgroundColor: c, borderWidth: selectedColor === c ? 3 : 0, borderColor: '#5D5D5D' }]} />
            ))}
          </View>
          <TouchableOpacity style={styles.saveBtn} onPress={saveEvent}><Text style={styles.saveText}>Save Shared Event</Text></TouchableOpacity>
          {activeEventId && <Button title="Delete" color="red" onPress={deleteEvent} />}
          <Button title="Cancel" onPress={() => setModalVisible(false)} color="#666" />
        </View></View>
      </Modal>

      <View style={styles.footer}>
        <Button title="Sign Out" onPress={() => supabase.auth.signOut()} color="#ddd" />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', paddingTop: 60 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { alignItems: 'center', marginBottom: 20 },
  greetingText: { fontSize: 14, color: '#AAA' },
  headerText: { fontSize: 32, fontWeight: '700', color: '#5D5D5D' },
  syncBadge: { backgroundColor: '#f0f0f0', paddingHorizontal: 10, borderRadius: 10, marginTop: 5 },
  syncText: { fontSize: 11, color: '#999' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', padding: 25 },
  modalContent: { backgroundColor: 'white', padding: 30, borderRadius: 30 },
  modalTitle: { fontSize: 22, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  input: { borderWidth: 1, borderColor: '#eee', borderRadius: 15, padding: 15, marginBottom: 20 },
  labelRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 25, justifyContent: 'center' },
  labelChip: { backgroundColor: '#f9f9f9', padding: 10, borderRadius: 20, borderWidth: 1, borderColor: '#eee' },
  colorRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 30 },
  colorCircle: { width: 50, height: 50, borderRadius: 25 },
  saveBtn: { backgroundColor: '#B2E2F2', padding: 18, borderRadius: 18, alignItems: 'center', marginBottom: 15 },
  saveText: { fontWeight: 'bold' },
  footer: { padding: 40, gap: 10 }
});
