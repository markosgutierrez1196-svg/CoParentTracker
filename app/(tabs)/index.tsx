import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Calendar } from 'react-native-calendars';

export default function HomeScreen() {
  // This "state" remembers the selected date
  const [selected, setSelected] = useState('');

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Co-Parenting Tracker</Text>
      
      <Calendar
        onDayPress={(day: any) => {
          setSelected(day.dateString); // Update the memory with the new date
        }}
        markedDates={{
          [selected]: { selected: true, disableTouchEvent: true, selectedColor: '#00adf5' }
        }}
        theme={{
          todayTextColor: '#00adf5',
          selectedDayBackgroundColor: '#00adf5',
          arrowColor: '#00adf5',
        }}
      />

      <View style={styles.infoBox}>
        <Text>Selected Date: {selected || "None"}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 60, backgroundColor: 'white' },
  title: { fontSize: 22, fontWeight: 'bold', textAlign: 'center', marginBottom: 20 },
  infoBox: { marginTop: 20, padding: 20, alignItems: 'center' }
});
