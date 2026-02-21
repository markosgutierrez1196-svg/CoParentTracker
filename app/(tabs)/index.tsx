import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, ActivityIndicator, Modal, TextInput, Button, Alert, TouchableOpacity } from 'react-native';
import { Calendar } from 'react-native-calendars';
import { supabase } from '../../supabase'; 
import { Session } from '@supabase/supabase-js';
import Login from './login';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [note, setNote] = useState('');
  const [events, setEvents] = useState({}); 
  const [activeEventId, setActiveEventId] = useState<string | null>(null);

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

  async function fetchEvents() {
    if (!session?.user?.id) return;
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .eq('user_id', session.user.id);

    if (data) {
      const formatted = {};
      data.forEach(item => {
        formatted[item.event_date] = { 
          marked: true, 
          dotColor: 'blue', 
          note: item.note, 
          id: item.id 
        };
      });
      setEvents(formatted);
    }
  }

  useEffect(() => {
    if (session) fetchEvents();
  }, [session]);

  const handleDayPress = (day: any) => {
    const dateString = day.dateString;
    setSelected(dateString);
    
    // Check if an event already exists for this day
    const existingEvent = events[dateString];
    if (existingEvent) {
      setNote(existingEvent.note);
      setActiveEventId(existingEvent.id);
    } else {
      setNote('');
      setActiveEventId(null);
    }
    setModalVisible(true);
  };

  async function saveEvent() {
    if (!note) return Alert.alert("Please enter a note");
    
    if (activeEventId) {
      // UPDATE existing event
      const { error } = await supabase
        .from('events')
        .update({ note: note })
        .eq('id', activeEventId);
      if (error) Alert.alert(error.message);
    } else {
      // INSERT new event
      const { error } = await supabase
        .from('events')
        .insert([{ user_id: session?.user?.id, event_date: selected, note: note }]);
      if (error) Alert.alert(error.message);
    }
    
    setModalVisible(false);
    fetchEvents();
  }

  async function deleteEvent() {
    if (!activeEventId) return;
    
    const { error } = await supabase
      .from('events')
      .delete()
      .eq('id', activeEventId);

    if (error) {
      Alert.alert(error.message);
    } else {
      setModalVisible(false);
      fetchEvents();
    }
  }

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" /></View>;
  if (!session) return <Login />;

  return (
    <View style={styles.container}>
      <Text style={styles.headerText}>Parenting Tracker</Text>
      
      <Calendar
        onDayPress={handleDayPress}
        markedDates={{
          ...events,
          [selected]: { selected: true, selectedColor: 'blue', marked: events[selected]?.marked }
        }}
      />

      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{activeEventId ? 'Edit Event' : 'Add Event'} for {selected}</Text>
            <TextInput 
              placeholder="Event details..." 
              style={styles.input} 
              onChangeText={setNote}
              value={note}
            />
            <View style={styles.buttonColumn}>
              <Button title={activeEventId ? "Update Note" : "Save Event"} onPress={saveEvent} />
              {activeEventId && (
                <TouchableOpacity style={styles.deleteBtn} onPress={deleteEvent}>
                  <Text style={styles.deleteText}>Delete Event</Text>
                </TouchableOpacity>
              )}
              <Button title="Cancel" onPress={() => setModalVisible(false)} color="#666" />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 60, backgroundColor: '#f9f9f9' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerText: { fontSize: 22, fontWeight: 'bold', textAlign: 'center', marginBottom: 20 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: 'white', padding: 25, borderRadius: 15 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 12, marginBottom: 20 },
  buttonColumn: { gap: 10 },
  deleteBtn: { backgroundColor: '#ffeded', padding: 10, borderRadius: 5, alignItems: 'center' },
  deleteText: { color: 'red', fontWeight: 'bold' }
});
