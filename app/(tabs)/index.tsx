import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, View, Text, SafeAreaView, ActivityIndicator, TouchableOpacity, Modal, TextInput, Alert, Animated, KeyboardAvoidingView, Platform } from 'react-native';
import { Calendar } from 'react-native-calendars';
import { StatusBar } from 'expo-status-bar';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://jyouzpkuxorvxjlhtllu.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_pHJ2BHzVkqHA0oe6Mz7N0A_VbGnjmF1';
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const COLORS = {
  background: '#121212',
  card: '#1E1E1E',
  primary: '#3B82F6',
  textPrimary: '#FFFFFF',
  textSecondary: '#A1A1AA',
  accent: '#10B981',
  danger: '#EF4444',
};

export default function App() {
  // Auth State
  const [user, setUser] = useState<any>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // App State
  const [selected, setSelected] = useState('');
  const [markedDates, setMarkedDates] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  // Animation Values
  const fadeAnim = useRef(new Animated.Value(0)).current; 
  const slideAnim = useRef(new Animated.Value(10)).current; 
  const buttonScale = useRef(new Animated.Value(1)).current; 

  // --- 1. AUTHENTICATION LOGIC ---

  useEffect(() => {
    // Check current session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) loadData();
    });

    // Listen for auth changes (login/logout)
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) loadData();
    });

    return () => authListener.subscription.unsubscribe();
  }, []);

  async function handleLogin() {
    if (!email || !password) return Alert.alert("Error", "Please fill in all fields");
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) Alert.alert("Login Failed", error.message);
    setLoading(false);
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    setMarkedDates({}); // Clear local data on logout
  }

  // --- 2. DATA LOGIC ---

  useEffect(() => {
    if (user) {
      fadeAnim.setValue(0);
      slideAnim.setValue(10);
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: 0, duration: 400, useNativeDriver: true })
      ]).start();
    }
  }, [selected, user]);

  async function loadData() {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('overnights').select('*');
      if (error) throw error;

      const dots: Record<string, any> = {};
      data.forEach((item: any) => {
        const dateKey = item.date || item.created_at;
        if (dateKey) {
          const formattedDate = dateKey.split('T')[0];
          dots[formattedDate] = { 
            marked: true, 
            dotColor: COLORS.primary,
            notes: item.notes 
          };
        }
      });
      setMarkedDates(dots);
    } catch (e: any) {
      console.error(e.message);
    } finally {
      setLoading(false);
    }
  }

  const animateButton = () => {
    Animated.sequence([
      Animated.timing(buttonScale, { toValue: 0.95, duration: 100, useNativeDriver: true }),
      Animated.timing(buttonScale, { toValue: 1, duration: 100, useNativeDriver: true })
    ]).start();
  };

  async function handleAddEvent() {
    if (!selected) return;
    animateButton();
    setSaving(true);
    try {
      const { error } = await supabase
        .from('overnights')
        .insert([{ date: selected, notes: note, user_id: user.id }]);

      if (error) throw error;
      setNote('');
      setModalVisible(false);
      loadData();
    } catch (e: any) {
      Alert.alert("Sync Error", e.message);
    } finally {
      setSaving(false);
    }
  }

  const confirmDelete = (date: string) => {
    Alert.alert("Delete Event", "Remove this overnight stay?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: async () => {
          await supabase.from('overnights').delete().eq('date', date);
          loadData();
      }}
    ]);
  };

  // --- 3. RENDER LOGIC ---

  // LOGIN SCREEN
  if (!user) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.loginContainer}>
          <Text style={styles.title}>CoParentSync</Text>
          <Text style={styles.subtitle}>Sign in to sync schedule</Text>
          
          <TextInput 
            style={styles.input} 
            placeholder="Email" 
            placeholderTextColor="#666"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
          />
          <TextInput 
            style={styles.input} 
            placeholder="Password" 
            placeholderTextColor="#666"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
          
          <TouchableOpacity style={styles.saveBtn} onPress={handleLogin} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Login</Text>}
          </TouchableOpacity>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  // CALENDAR SCREEN
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>CoParentSync</Text>
            <Text style={styles.subtitle}>{user.email}</Text>
          </View>
          <TouchableOpacity onPress={handleSignOut} style={styles.signOutBtn}>
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>

        {loading && !Object.keys(markedDates).length ? (
          <View style={styles.loader}><ActivityIndicator size="large" color={COLORS.primary} /></View>
        ) : (
          <Calendar
            theme={{
              backgroundColor: COLORS.card,
              calendarBackground: COLORS.card,
              textSectionTitleColor: COLORS.textSecondary,
              selectedDayBackgroundColor: COLORS.primary,
              selectedDayTextColor: '#ffffff',
              todayTextColor: COLORS.primary,
              dayTextColor: COLORS.textPrimary,
              monthTextColor: COLORS.textPrimary,
              arrowColor: COLORS.primary,
            }}
            style={styles.calendar}
            onDayPress={(day) => setSelected(day.dateString)}
            markedDates={{
              ...markedDates,
              [selected]: { ...markedDates[selected], selected: true }
            }}
          />
        )}

        <Animated.View style={[styles.detailsBox, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.statusCard}>
            {markedDates[selected] ? (
              <View>
                <Text style={styles.statusText}>✅ Overnight Confirmed</Text>
                {markedDates[selected].notes && <Text style={styles.noteDisplay}>"{markedDates[selected].notes}"</Text>}
                <TouchableOpacity style={styles.deleteBtn} onPress={() => confirmDelete(selected)}>
                  <Text style={styles.deleteText}>Remove Event</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.emptyContent}>
                <Text style={styles.emptyText}>{selected ? `No plans for ${selected}` : 'Select a date'}</Text>
                {selected && (
                  <TouchableOpacity style={styles.addBtn} onPress={() => setModalVisible(true)}>
                    <Text style={styles.btnText}>+ Add Overnight</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>
        </Animated.View>

        <Modal visible={modalVisible} animationType="fade" transparent={true}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Add Note: {selected}</Text>
              <TextInput 
                style={styles.input}
                placeholder="Ex: Pickup at Park"
                placeholderTextColor="#666"
                value={note}
                onChangeText={setNote}
                multiline
              />
              <View style={styles.modalButtons}>
                <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
                <Animated.View style={{ flex: 1, transform: [{ scale: buttonScale }] }}>
                  <TouchableOpacity style={styles.saveBtn} onPress={handleAddEvent} disabled={saving}>
                    {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Save to Cloud</Text>}
                  </TouchableOpacity>
                </Animated.View>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  container: { flex: 1, padding: 20 },
  loginContainer: { flex: 1, justifyContent: 'center', padding: 30 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title: { fontSize: 28, fontWeight: '800', color: COLORS.textPrimary },
  subtitle: { fontSize: 14, color: COLORS.textSecondary },
  signOutBtn: { padding: 8, backgroundColor: '#333', borderRadius: 8 },
  signOutText: { color: COLORS.danger, fontSize: 12, fontWeight: 'bold' },
  calendar: { borderRadius: 16, overflow: 'hidden' },
  loader: { height: 300, justifyContent: 'center' },
  detailsBox: { marginTop: 20, flex: 1 },
  statusCard: { backgroundColor: COLORS.card, padding: 20, borderRadius: 12, borderLeftWidth: 4, borderLeftColor: COLORS.primary },
  statusText: { color: COLORS.textPrimary, fontWeight: '600', fontSize: 16 },
  noteDisplay: { color: COLORS.textSecondary, fontStyle: 'italic', marginTop: 8 },
  deleteBtn: { marginTop: 15 },
  deleteText: { color: COLORS.danger, fontSize: 13, fontWeight: 'bold' },
  emptyContent: { alignItems: 'center' },
  emptyText: { color: COLORS.textSecondary, marginBottom: 12 },
  addBtn: { backgroundColor: COLORS.primary, paddingVertical: 10, paddingHorizontal: 20, borderRadius: 8 },
  btnText: { color: '#fff', fontWeight: 'bold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: COLORS.card, borderRadius: 20, padding: 25 },
  modalTitle: { fontSize: 18, color: '#fff', marginBottom: 15, fontWeight: 'bold' },
  input: { backgroundColor: '#121212', color: '#fff', padding: 15, borderRadius: 10, marginBottom: 15, minHeight: 60 },
  modalButtons: { flexDirection: 'row', gap: 10 },
  cancelBtn: { padding: 15, flex: 1, alignItems: 'center' },
  cancelText: { color: COLORS.textSecondary },
  saveBtn: { backgroundColor: COLORS.accent, padding: 15, borderRadius: 10, alignItems: 'center' },
});
