import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Calendar } from 'react-native-calendars';

export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Co-Parenting Tracker Calendar</Text>
      
      <Calendar
        onDayPress={(day: any) => {
          console.log('selected day', day);
          alert(`You selected ${day.dateString}`);
        }}
        theme={{
          todayTextColor: '#00adf5',
          selectedDayBackgroundColor: '#00adf5',
          arrowColor: '#00adf5',
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 60,
    backgroundColor: 'white',
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
});
