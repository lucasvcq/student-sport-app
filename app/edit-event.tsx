import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { db } from '../firebase/firebaseConfig';

export default function EditEventScreen() {
  const params = useLocalSearchParams();
  const eventId = params.id as string;

  const [form, setForm] = useState({
    titre: '',
    date: '',
    heure: '',
    duree: '',
    lieu: '',
  });

  const [assoPlayers, setAssoPlayers] = useState<any[]>([]);
  const [selectedPlayers, setSelectedPlayers] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [eventName, setEventName] = useState('');

  const [showTitleDropdown, setShowTitleDropdown] = useState(false);
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [showTimeModal, setShowTimeModal] = useState(false);
  const [showDurationModal, setShowDurationModal] = useState(false);

  const [calendarDate, setCalendarDate] = useState(new Date());

  const [selectedHour, setSelectedHour] = useState('18');
  const [selectedMinute, setSelectedMinute] = useState('00');

  const [selectedDurationHour, setSelectedDurationHour] = useState('01');
  const [selectedDurationMinute, setSelectedDurationMinute] = useState('30');

  const eventTitles = ['Entraînement', 'Match'];

  const hours = Array.from({ length: 24 }, (_, i) =>
    String(i).padStart(2, '0')
  );

  const minutes = Array.from({ length: 12 }, (_, i) =>
    String(i * 5).padStart(2, '0')
  );

  const durationHours = Array.from({ length: 6 }, (_, i) =>
    String(i).padStart(2, '0')
  );

  const durationMinutes = Array.from({ length: 12 }, (_, i) =>
    String(i * 5).padStart(2, '0')
  );

  useEffect(() => {
    const fetchData = async () => {
      try {
        const eventRef = doc(db, 'events', eventId);
        const eventSnap = await getDoc(eventRef);

        if (!eventSnap.exists()) {
          Alert.alert('Erreur', 'Événement introuvable.');
          router.back();
          return;
        }

        const eventInfo = eventSnap.data();

        const currentTitre =
          eventInfo.titre ||
          (eventInfo.type
            ? String(eventInfo.type).charAt(0).toUpperCase() +
              String(eventInfo.type).slice(1)
            : '');

        const currentDate = eventInfo.date || '';
        const currentHeure = eventInfo.heure || '';
        const currentDuree =
          eventInfo.duree || eventInfo.durée || eventInfo.duration || '';

        setEventName(eventInfo.assoNom || eventInfo.sport || '');

        setForm({
          titre: currentTitre,
          date: currentDate,
          heure: currentHeure,
          duree: currentDuree,
          lieu: eventInfo.lieu || '',
        });

        if (currentHeure.includes(':')) {
          const [hour, minute] = currentHeure.split(':');
          setSelectedHour(hour || '18');
          setSelectedMinute(minute || '00');
        } else if (currentHeure.includes('h')) {
          const [hour, minute] = currentHeure.split('h');
          setSelectedHour(hour || '18');
          setSelectedMinute(minute || '00');
        }

        if (currentDuree) {
          const parsedDuration = parseDuration(currentDuree);
          setSelectedDurationHour(parsedDuration.hour);
          setSelectedDurationMinute(parsedDuration.minute);
        }

        if (currentDate) {
          const parsedDate = parseFrenchDate(currentDate);
          if (parsedDate) {
            setCalendarDate(parsedDate);
          }
        }

        setSelectedPlayers(eventInfo.joueursIds || []);

        if (eventInfo.assoId) {
          const q = query(
            collection(db, 'users'),
            where('associations', 'array-contains', eventInfo.assoId)
          );

          const playersSnap = await getDocs(q);
          setAssoPlayers(playersSnap.docs.map(d => ({ id: d.id, ...d.data() })));
        }
      } catch (e) {
        console.error(e);
        Alert.alert('Erreur', 'Impossible de récupérer les informations.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [eventId]);

  const parseFrenchDate = (dateText: string) => {
    const parts = dateText.split('/');

    if (parts.length !== 3) return null;

    const day = Number(parts[0]);
    const month = Number(parts[1]) - 1;
    const year = Number(parts[2]);

    if (!day || month < 0 || !year) return null;

    return new Date(year, month, day);
  };

  const parseDuration = (durationText: string) => {
    let hour = '00';
    let minute = '00';

    const cleanDuration = String(durationText).toLowerCase();

    if (cleanDuration.includes('h')) {
      const [h, m] = cleanDuration.split('h');
      hour = String(Number(h || 0)).padStart(2, '0');
      minute = String(Number(m || 0)).padStart(2, '0');
    } else if (cleanDuration.includes(':')) {
      const [h, m] = cleanDuration.split(':');
      hour = String(Number(h || 0)).padStart(2, '0');
      minute = String(Number(m || 0)).padStart(2, '0');
    }

    return { hour, minute };
  };

  const formatDate = (date: Date) => {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();

    return `${day}/${month}/${year}`;
  };

  const getMonthLabel = (date: Date) => {
    return date.toLocaleDateString('fr-FR', {
      month: 'long',
      year: 'numeric',
    });
  };

  const calendarDays = useMemo(() => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);

    const firstWeekDay =
      firstDayOfMonth.getDay() === 0 ? 6 : firstDayOfMonth.getDay() - 1;

    const daysInMonth = lastDayOfMonth.getDate();
    const days: Array<number | null> = [];

    for (let i = 0; i < firstWeekDay; i++) {
      days.push(null);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      days.push(day);
    }

    return days;
  }, [calendarDate]);

  const selectDate = (day: number) => {
    const selectedDate = new Date(
      calendarDate.getFullYear(),
      calendarDate.getMonth(),
      day
    );

    setForm(previousForm => ({
      ...previousForm,
      date: formatDate(selectedDate),
    }));

    setShowCalendarModal(false);
  };

  const changeMonth = (direction: 'previous' | 'next') => {
    setCalendarDate(previousDate => {
      const newDate = new Date(previousDate);

      if (direction === 'previous') {
        newDate.setMonth(newDate.getMonth() - 1);
      } else {
        newDate.setMonth(newDate.getMonth() + 1);
      }

      return newDate;
    });
  };

  const confirmTime = () => {
    setForm(previousForm => ({
      ...previousForm,
      heure: `${selectedHour}:${selectedMinute}`,
    }));

    setShowTimeModal(false);
  };

  const confirmDuration = () => {
    const hourNumber = Number(selectedDurationHour);
    const minuteNumber = Number(selectedDurationMinute);

    let label = '';

    if (hourNumber > 0) {
      label += `${hourNumber}h`;
    }

    if (minuteNumber > 0) {
      label += `${String(minuteNumber).padStart(2, '0')}`;
    }

    if (!label) {
      label = '0h00';
    }

    setForm(previousForm => ({
      ...previousForm,
      duree: label,
    }));

    setShowDurationModal(false);
  };

  const handleUpdate = async () => {
    if (!form.titre || !form.date || !form.heure || !form.duree || !form.lieu) {
      return Alert.alert('Erreur', 'Tous les champs sont obligatoires.');
    }

    setSaving(true);

    try {
      const selectedPlayerNames = assoPlayers
        .filter(p => selectedPlayers.includes(p.id))
        .map(p => `${p.prenom} ${p.nom}`);

      await updateDoc(doc(db, 'events', eventId), {
        titre: form.titre,
        type: form.titre.toLowerCase(),
        date: form.date,
        heure: form.heure,
        duree: form.duree,
        lieu: form.lieu,
        joueursIds: selectedPlayers,
        joueurs: selectedPlayerNames,
      });

      Alert.alert('Succès', 'Événement mis à jour !');
      router.back();
    } catch (e) {
      Alert.alert('Erreur', 'Modification impossible.');
    } finally {
      setSaving(false);
    }
  };

  const togglePlayer = (id: string) => {
    if (selectedPlayers.includes(id)) {
      setSelectedPlayers(selectedPlayers.filter(pId => pId !== id));
    } else {
      setSelectedPlayers([...selectedPlayers, id]);
    }
  };

  const renderPickerColumn = (
    values: string[],
    selectedValue: string,
    onSelect: (value: string) => void,
    suffix?: string
  ) => {
    return (
      <ScrollView
        style={styles.pickerColumn}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.pickerColumnContent}
      >
        {values.map(value => {
          const isSelected = selectedValue === value;

          return (
            <TouchableOpacity
              key={value}
              style={[
                styles.pickerItem,
                isSelected && styles.pickerItemActive,
              ]}
              onPress={() => onSelect(value)}
            >
              <Text
                style={[
                  styles.pickerItemText,
                  isSelected && styles.pickerItemTextActive,
                ]}
              >
                {value}
                {suffix || ''}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center' }]}>
        <ActivityIndicator size="large" color="#00C9A7" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>

          <Text style={styles.title}>Modifier : {eventName}</Text>
        </View>

        <ScrollView
          contentContainerStyle={styles.formContainer}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.label}>Type d'événement</Text>

          <TouchableOpacity
            style={styles.selectInput}
            onPress={() => setShowTitleDropdown(!showTitleDropdown)}
          >
            <Text
              style={[
                styles.selectInputText,
                !form.titre && styles.placeholderText,
              ]}
            >
              {form.titre || 'Sélectionner un type'}
            </Text>

            <Ionicons
              name={showTitleDropdown ? 'chevron-up' : 'chevron-down'}
              size={20}
              color="#94A3B8"
            />
          </TouchableOpacity>

          {showTitleDropdown && (
            <View style={styles.dropdown}>
              {eventTitles.map(title => (
                <TouchableOpacity
                  key={title}
                  style={styles.dropdownItem}
                  onPress={() => {
                    setForm(previousForm => ({
                      ...previousForm,
                      titre: title,
                    }));
                    setShowTitleDropdown(false);
                  }}
                >
                  <Text style={styles.dropdownText}>{title}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <Text style={styles.label}>Date</Text>

          <TouchableOpacity
            style={styles.selectInput}
            onPress={() => setShowCalendarModal(true)}
          >
            <Text
              style={[
                styles.selectInputText,
                !form.date && styles.placeholderText,
              ]}
            >
              {form.date || 'Sélectionner une date'}
            </Text>

            <Ionicons name="calendar-outline" size={20} color="#94A3B8" />
          </TouchableOpacity>

          <Text style={styles.label}>Heure</Text>

          <TouchableOpacity
            style={styles.selectInput}
            onPress={() => setShowTimeModal(true)}
          >
            <Text
              style={[
                styles.selectInputText,
                !form.heure && styles.placeholderText,
              ]}
            >
              {form.heure || 'Sélectionner une heure'}
            </Text>

            <Ionicons name="time-outline" size={20} color="#94A3B8" />
          </TouchableOpacity>

          <Text style={styles.label}>Durée</Text>

          <TouchableOpacity
            style={styles.selectInput}
            onPress={() => setShowDurationModal(true)}
          >
            <Text
              style={[
                styles.selectInputText,
                !form.duree && styles.placeholderText,
              ]}
            >
              {form.duree || 'Sélectionner une durée'}
            </Text>

            <Ionicons name="hourglass-outline" size={20} color="#94A3B8" />
          </TouchableOpacity>

          <Text style={styles.label}>Lieu</Text>

          <TextInput
            style={styles.input}
            value={form.lieu}
            placeholder="Stade, Gymnase..."
            placeholderTextColor="#64748B"
            returnKeyType="done"
            onChangeText={text =>
              setForm(previousForm => ({
                ...previousForm,
                lieu: text,
              }))
            }
          />

          <Text style={styles.playersLabel}>Modifier les joueurs convoqués</Text>

          {assoPlayers.length === 0 ? (
            <Text style={{ color: '#64748B' }}>
              Aucun joueur disponible dans ce club.
            </Text>
          ) : (
            assoPlayers.map(p => {
              const isSelected = selectedPlayers.includes(p.id);

              return (
                <TouchableOpacity
                  key={p.id}
                  style={[styles.player, isSelected && styles.playerActive]}
                  onPress={() => togglePlayer(p.id)}
                >
                  <Ionicons
                    name={isSelected ? 'checkmark-circle' : 'ellipse-outline'}
                    size={20}
                    color={isSelected ? '#00C9A7' : '#64748B'}
                    style={{ marginRight: 10 }}
                  />

                  <Text style={{ color: isSelected ? 'white' : '#94A3B8' }}>
                    {p.prenom} {p.nom}
                  </Text>
                </TouchableOpacity>
              );
            })
          )}

          <TouchableOpacity
            style={styles.submitBtn}
            onPress={handleUpdate}
            disabled={saving}
          >
            <Text style={styles.submitText}>
              {saving ? 'Mise à jour...' : 'Enregistrer les modifications'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={showCalendarModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.calendarModal}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => changeMonth('previous')}>
                <Ionicons name="chevron-back" size={26} color="white" />
              </TouchableOpacity>

              <Text style={styles.modalTitle}>{getMonthLabel(calendarDate)}</Text>

              <TouchableOpacity onPress={() => changeMonth('next')}>
                <Ionicons name="chevron-forward" size={26} color="white" />
              </TouchableOpacity>
            </View>

            <View style={styles.weekDaysRow}>
              {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((day, index) => (
                <Text key={`${day}-${index}`} style={styles.weekDayText}>
                  {day}
                </Text>
              ))}
            </View>

            <View style={styles.calendarGrid}>
              {calendarDays.map((day, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.calendarDay,
                    day ? { borderRadius: 21 } : null,
                  ]}
                  disabled={!day}
                  onPress={() => {
                    if (day) {
                      selectDate(day);
                    }
                  }}
                >
                  <Text
                    style={[
                      styles.calendarDayText,
                      !day ? styles.calendarDayTextEmpty : null,
                    ]}
                  >
                    {day || ''}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={styles.cancelModalBtn}
              onPress={() => setShowCalendarModal(false)}
            >
              <Text style={styles.cancelModalText}>Annuler</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={showTimeModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.pickerModal}>
            <Text style={styles.modalTitle}>Sélectionner l'heure</Text>

            <View style={styles.pickerRow}>
              {renderPickerColumn(hours, selectedHour, setSelectedHour, ' h')}
              {renderPickerColumn(minutes, selectedMinute, setSelectedMinute)}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalSecondaryBtn}
                onPress={() => setShowTimeModal(false)}
              >
                <Text style={styles.modalSecondaryText}>Annuler</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.modalPrimaryBtn} onPress={confirmTime}>
                <Text style={styles.modalPrimaryText}>Valider</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={showDurationModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.pickerModal}>
            <Text style={styles.modalTitle}>Sélectionner la durée</Text>

            <View style={styles.pickerRow}>
              {renderPickerColumn(
                durationHours,
                selectedDurationHour,
                setSelectedDurationHour,
                ' h'
              )}

              {renderPickerColumn(
                durationMinutes,
                selectedDurationMinute,
                setSelectedDurationMinute,
                ' min'
              )}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalSecondaryBtn}
                onPress={() => setShowDurationModal(false)}
              >
                <Text style={styles.modalSecondaryText}>Annuler</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalPrimaryBtn}
                onPress={confirmDuration}
              >
                <Text style={styles.modalPrimaryText}>Valider</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B1120',
  },

  keyboardContainer: {
    flex: 1,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },

  backBtn: {
    marginRight: 15,
    padding: 5,
  },

  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    flex: 1,
  },

  formContainer: {
    padding: 20,
    paddingBottom: 130,
  },

  label: {
    color: '#ffffff',
    fontSize: 15,
    marginBottom: 6,
    marginTop: 6,
  },

  playersLabel: {
    color: '#00C9A7',
    fontWeight: 'bold',
    marginBottom: 8,
    marginTop: 18,
  },

  input: {
    backgroundColor: '#1E293B',
    color: 'white',
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 12,
  },

  selectInput: {
    backgroundColor: '#1E293B',
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  selectInputText: {
    color: 'white',
    fontSize: 15,
    fontWeight: '500',
  },

  placeholderText: {
    color: '#64748B',
    fontWeight: '400',
  },

  dropdown: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    marginTop: -6,
    marginBottom: 12,
    overflow: 'hidden',
  },

  dropdownItem: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },

  dropdownText: {
    color: 'white',
    fontSize: 15,
    fontWeight: '600',
  },

  player: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#1E293B',
    borderRadius: 10,
    marginTop: 5,
    borderWidth: 1,
    borderColor: '#334155',
  },

  playerActive: {
    borderColor: '#00C9A7',
    backgroundColor: '#00C9A720',
  },

  submitBtn: {
    backgroundColor: '#3B82F6',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 40,
  },

  submitText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  calendarModal: {
    width: '100%',
    backgroundColor: '#1E293B',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },

  pickerModal: {
    width: '100%',
    backgroundColor: '#1E293B',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },

  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  modalTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    textTransform: 'capitalize',
  },

  weekDaysRow: {
    flexDirection: 'row',
    marginTop: 20,
    marginBottom: 8,
  },

  weekDayText: {
    flex: 1,
    color: '#94A3B8',
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: 12,
  },

  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },

  calendarDay: {
    width: `${100 / 7}%`,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 3,
  },

  calendarDayText: {
    color: 'white',
    fontWeight: 'bold',
  },

  calendarDayTextEmpty: {
    color: 'transparent',
  },

  cancelModalBtn: {
    marginTop: 15,
    padding: 15,
    alignItems: 'center',
  },

  cancelModalText: {
    color: '#94A3B8',
    fontWeight: 'bold',
  },

  pickerRow: {
    flexDirection: 'row',
    gap: 15,
    marginTop: 25,
    marginBottom: 20,
  },

  pickerColumn: {
    flex: 1,
    maxHeight: 230,
    backgroundColor: '#0B1120',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#334155',
  },

  pickerColumnContent: {
    paddingVertical: 12,
  },

  pickerItem: {
    height: 45,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 10,
    borderRadius: 12,
  },

  pickerItemActive: {
    backgroundColor: '#00C9A7',
  },

  pickerItemText: {
    color: '#94A3B8',
    fontSize: 18,
    fontWeight: 'bold',
  },

  pickerItemTextActive: {
    color: 'white',
  },

  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },

  modalSecondaryBtn: {
    flex: 1,
    backgroundColor: '#0B1120',
    padding: 15,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },

  modalPrimaryBtn: {
    flex: 1,
    backgroundColor: '#00C9A7',
    padding: 15,
    borderRadius: 14,
    alignItems: 'center',
  },

  modalSecondaryText: {
    color: '#94A3B8',
    fontWeight: 'bold',
  },

  modalPrimaryText: {
    color: 'white',
    fontWeight: 'bold',
  },
});