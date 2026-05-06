import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import {
  addDoc,
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  where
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
import { auth, db } from '../firebase/firebaseConfig';

export default function CreateEventScreen() {
  const [allAssos, setAllAssos] = useState<any[]>([]);
  const [selectedAsso, setSelectedAsso] = useState<any>(null);
  
  const [assoPlayers, setAssoPlayers] = useState<any[]>([]);
  const [selectedPlayers, setSelectedPlayers] = useState<string[]>([]);

  const [form, setForm] = useState({
    titre: '',
    date: '',
    heure: '',
    duree: '',
    lieu: '',
  });

  const [loading, setLoading] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  
  // NOUVEAU : Récurrence et limite de date
  const [isRecurrent, setIsRecurrent] = useState(false);
  const [recurrenceType, setRecurrenceType] = useState<'weekly' | 'biweekly' | 'monthly'>('weekly');
  const [showRecurrenceDropdown, setShowRecurrenceDropdown] = useState(false);
  
  const [startDateObj, setStartDateObj] = useState<Date>(new Date());
  const [recurrenceEndDateStr, setRecurrenceEndDateStr] = useState('');
  const [recurrenceEndDateObj, setRecurrenceEndDateObj] = useState<Date | null>(null);
  const [datePickerTarget, setDatePickerTarget] = useState<'start' | 'end'>('start');

  const recurrenceOptions = [
    { id: 'weekly', label: 'Toutes les semaines' },
    { id: 'biweekly', label: 'Toutes les 2 semaines' },
    { id: 'monthly', label: 'Tous les mois' }
  ];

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

  const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
  const minutes = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));
  const durationHours = Array.from({ length: 6 }, (_, i) => String(i).padStart(2, '0'));
  const durationMinutes = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));

  useEffect(() => {
    if (!auth.currentUser) return;

    const unsubUser = onSnapshot(
      doc(db, 'users', auth.currentUser.uid),
      async snap => {
        if (snap.exists()) {
          const roleData = snap.data();
          const isSuper = roleData.role === 'super_admin' || auth.currentUser?.email === 'admin@icam.fr';
          setIsSuperAdmin(isSuper);

          if (!isSuper && roleData.adminAssoId) {
            setSelectedAsso({ id: roleData.adminAssoId, nom: roleData.adminAssoNom });
          } else {
            const snapAssos = await getDocs(collection(db, 'associations'));
            setAllAssos(snapAssos.docs.map(d => ({ id: d.id, ...d.data() })));
          }
        }
      }
    );

    return unsubUser;
  }, []);

  useEffect(() => {
    if (!selectedAsso) {
      setAssoPlayers([]);
      setSelectedPlayers([]);
      return;
    }
    const fetchPlayers = async () => {
      const q = query(collection(db, 'users'), where('associations', 'array-contains', selectedAsso.id));
      const playersSnap = await getDocs(q);
      setAssoPlayers(playersSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    };
    fetchPlayers();
  }, [selectedAsso]);

  const togglePlayer = (id: string) => {
    if (selectedPlayers.includes(id)) {
      setSelectedPlayers(selectedPlayers.filter(pId => pId !== id));
    } else {
      setSelectedPlayers([...selectedPlayers, id]);
    }
  };

  const formatDate = (date: Date) => {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const getMonthLabel = (date: Date) => {
    return date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  };

  const calendarDays = useMemo(() => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);

    const firstWeekDay = firstDayOfMonth.getDay() === 0 ? 6 : firstDayOfMonth.getDay() - 1;
    const daysInMonth = lastDayOfMonth.getDate();
    const days: Array<number | null> = [];

    for (let i = 0; i < firstWeekDay; i++) { days.push(null); }
    for (let day = 1; day <= daysInMonth; day++) { days.push(day); }

    return days;
  }, [calendarDate]);

  // Détermine la date maximale de fin autorisée (1er août de l'année scolaire)
  const getMaxRecurrenceDate = (start: Date) => {
    let endYear = start.getFullYear();
    if (start.getMonth() >= 7) { // 7 = Août
      endYear += 1;
    }
    return new Date(endYear, 7, 1); // 1er Août
  };

  const openCalendar = (target: 'start' | 'end') => {
    setDatePickerTarget(target);
    setShowCalendarModal(true);
  };

  const selectDate = (day: number) => {
    const selectedDate = new Date(calendarDate.getFullYear(), calendarDate.getMonth(), day);
    
    if (datePickerTarget === 'start') {
      setForm(previousForm => ({ ...previousForm, date: formatDate(selectedDate) }));
      setStartDateObj(selectedDate);
      
      // On réinitialise la date de fin pour éviter les incohérences
      setRecurrenceEndDateStr('');
      setRecurrenceEndDateObj(null);
      setShowCalendarModal(false);
    } else {
      // Vérification des règles pour la date de fin
      const maxDate = getMaxRecurrenceDate(startDateObj);
      
      if (selectedDate > maxDate) {
        Alert.alert("Limite dépassée", `L'année scolaire se termine le ${formatDate(maxDate)}.\nVous ne pouvez pas programmer d'entraînements récurrents au-delà.`);
        return;
      }
      if (selectedDate < startDateObj) {
        Alert.alert("Date invalide", "La date de fin doit obligatoirement être après le premier entraînement.");
        return;
      }

      setRecurrenceEndDateStr(formatDate(selectedDate));
      setRecurrenceEndDateObj(selectedDate);
      setShowCalendarModal(false);
    }
  };

  const changeMonth = (direction: 'previous' | 'next') => {
    setCalendarDate(previousDate => {
      const newDate = new Date(previousDate);
      if (direction === 'previous') newDate.setMonth(newDate.getMonth() - 1);
      else newDate.setMonth(newDate.getMonth() + 1);
      return newDate;
    });
  };

  const confirmTime = () => {
    setForm(previousForm => ({ ...previousForm, heure: `${selectedHour}:${selectedMinute}` }));
    setShowTimeModal(false);
  };

  const confirmDuration = () => {
    const hourNumber = Number(selectedDurationHour);
    const minuteNumber = Number(selectedDurationMinute);
    let label = '';
    if (hourNumber > 0) label += `${hourNumber}h`;
    if (minuteNumber > 0) label += `${String(minuteNumber).padStart(2, '0')}`;
    if (!label) label = '0h00';

    setForm(previousForm => ({ ...previousForm, duree: label }));
    setShowDurationModal(false);
  };

  const handleCreate = async () => {
    if (!selectedAsso || !form.titre || !form.date || !form.heure || !form.duree || !form.lieu) {
      return Alert.alert('Erreur', 'Tous les champs sont obligatoires.');
    }

    if (isRecurrent && !recurrenceEndDateObj) {
      return Alert.alert('Erreur', 'Veuillez choisir jusqu\'à quelle date répéter cet événement.');
    }

    setLoading(true);

    try {
      const selectedPlayerNames = assoPlayers
        .filter(p => selectedPlayers.includes(p.id))
        .map(p => `${p.prenom} ${p.nom}`);

      const datesToCreate: Date[] = [];

      if (isRecurrent && recurrenceEndDateObj) {
        let currentD = new Date(startDateObj);
        const endDate = recurrenceEndDateObj;
        
        let maxEvents = 55; 
        while (currentD <= endDate && maxEvents > 0) {
          datesToCreate.push(new Date(currentD));
          
          if (recurrenceType === 'weekly') {
            currentD.setDate(currentD.getDate() + 7);
          } else if (recurrenceType === 'biweekly') {
            currentD.setDate(currentD.getDate() + 14);
          } else if (recurrenceType === 'monthly') {
            currentD.setMonth(currentD.getMonth() + 1);
          }
          maxEvents--;
        }
      } else {
        datesToCreate.push(startDateObj);
      }

      const promises = datesToCreate.map(dateObj => {
        return addDoc(collection(db, 'events'), {
          assoId: selectedAsso.id,
          assoNom: selectedAsso.nom,
          titre: form.titre,
          type: form.titre.toLowerCase(),
          date: formatDate(dateObj),
          heure: form.heure,
          duree: form.duree,
          lieu: form.lieu,
          joueursIds: selectedPlayers,
          joueurs: selectedPlayerNames,
          presences: {},
          createdAt: new Date().toISOString(),
          isRecurrent: isRecurrent,
          recurrenceType: isRecurrent ? recurrenceType : null
        });
      });

      await Promise.all(promises);

      Alert.alert('Succès', isRecurrent ? `${datesToCreate.length} événements programmés !` : 'Événement programmé !');
      router.back();
    } catch (e) {
      Alert.alert('Erreur', "Impossible de créer l'événement.");
    } finally {
      setLoading(false);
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
              style={[styles.pickerItem, isSelected && styles.pickerItemActive]}
              onPress={() => onSelect(value)}
            >
              <Text style={[styles.pickerItemText, isSelected && styles.pickerItemTextActive]}>
                {value}{suffix || ''}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView style={styles.keyboardContainer} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.title}>Nouvel événement</Text>
        </View>

        <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {isSuperAdmin ? (
            <>
              <Text style={styles.label}>Équipe concernée</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.assoScroll}>
                {allAssos.map(asso => (
                  <TouchableOpacity
                    key={asso.id}
                    style={[styles.chip, selectedAsso?.id === asso.id && styles.chipActive]}
                    onPress={() => setSelectedAsso(asso)}
                  >
                    <Text style={[styles.chipText, selectedAsso?.id === asso.id && styles.chipTextActive]}>{asso.nom}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </>
          ) : (
            <View style={styles.lockedAssoBox}>
              <Text style={styles.lockedLabel}>Événement créé pour :</Text>
              <Text style={styles.lockedAssoName}>{selectedAsso?.nom}</Text>
            </View>
          )}

          <Text style={styles.label}>Type d'évènement</Text>
          <TouchableOpacity style={styles.selectInput} onPress={() => setShowTitleDropdown(!showTitleDropdown)}>
            <Text style={[styles.selectInputText, !form.titre && styles.placeholderText]}>{form.titre || 'Sélectionner un évènement'}</Text>
            <Ionicons name={showTitleDropdown ? 'chevron-up' : 'chevron-down'} size={20} color="#94A3B8" />
          </TouchableOpacity>

          {showTitleDropdown && (
            <View style={styles.dropdown}>
              {eventTitles.map(title => (
                <TouchableOpacity
                  key={title}
                  style={styles.dropdownItem}
                  onPress={() => {
                    setForm(previousForm => ({ ...previousForm, titre: title }));
                    setShowTitleDropdown(false);
                  }}
                >
                  <Text style={styles.dropdownText}>{title}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <Text style={styles.label}>Date</Text>
          <TouchableOpacity style={styles.selectInput} onPress={() => openCalendar('start')}>
            <Text style={[styles.selectInputText, !form.date && styles.placeholderText]}>{form.date || 'Sélectionner une date'}</Text>
            <Ionicons name="calendar-outline" size={20} color="#94A3B8" />
          </TouchableOpacity>

          <Text style={styles.label}>Heure</Text>
          <TouchableOpacity style={styles.selectInput} onPress={() => setShowTimeModal(true)}>
            <Text style={[styles.selectInputText, !form.heure && styles.placeholderText]}>{form.heure || 'Sélectionner une heure'}</Text>
            <Ionicons name="time-outline" size={20} color="#94A3B8" />
          </TouchableOpacity>

          <Text style={styles.label}>Durée</Text>
          <TouchableOpacity style={styles.selectInput} onPress={() => setShowDurationModal(true)}>
            <Text style={[styles.selectInputText, !form.duree && styles.placeholderText]}>{form.duree || 'Sélectionner une durée'}</Text>
            <Ionicons name="hourglass-outline" size={20} color="#94A3B8" />
          </TouchableOpacity>

          <Text style={styles.label}>Lieu</Text>
          <TextInput
            style={styles.input}
            placeholder="Stade, Gymnase..."
            placeholderTextColor="#64748B"
            value={form.lieu}
            returnKeyType="done"
            onChangeText={text => setForm(previousForm => ({ ...previousForm, lieu: text }))}
          />

          {/* BOUTON ÉVÉNEMENT RÉCURRENT */}
          <TouchableOpacity style={styles.recurrentToggle} onPress={() => setIsRecurrent(!isRecurrent)}>
            <Ionicons name={isRecurrent ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={isRecurrent ? '#00C9A7' : '#64748B'} />
            <View style={{ marginLeft: 15, flex: 1 }}>
              <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 16 }}>Événement récurrent</Text>
              <Text style={{ color: '#94A3B8', fontSize: 12, marginTop: 2 }}>Programmer plusieurs dates</Text>
            </View>
          </TouchableOpacity>

          {/* PARAMÈTRES DE LA RÉCURRENCE */}
          {isRecurrent && (
            <View style={styles.recurrentBox}>
              <Text style={styles.label}>Fréquence de répétition</Text>
              <TouchableOpacity style={styles.selectInput} onPress={() => setShowRecurrenceDropdown(!showRecurrenceDropdown)}>
                <Text style={styles.selectInputText}>
                  {recurrenceOptions.find(o => o.id === recurrenceType)?.label}
                </Text>
                <Ionicons name={showRecurrenceDropdown ? 'chevron-up' : 'chevron-down'} size={20} color="#94A3B8" />
              </TouchableOpacity>

              {showRecurrenceDropdown && (
                <View style={styles.dropdown}>
                  {recurrenceOptions.map(opt => (
                    <TouchableOpacity
                      key={opt.id}
                      style={styles.dropdownItem}
                      onPress={() => {
                        setRecurrenceType(opt.id as any);
                        setShowRecurrenceDropdown(false);
                      }}
                    >
                      <Text style={styles.dropdownText}>{opt.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              <Text style={[styles.label, {marginTop: 5}]}>Jusqu'à quelle date ?</Text>
              <TouchableOpacity style={styles.selectInput} onPress={() => openCalendar('end')}>
                <Text style={[styles.selectInputText, !recurrenceEndDateStr && styles.placeholderText]}>
                  {recurrenceEndDateStr || 'Sélectionner la date de fin'}
                </Text>
                <Ionicons name="calendar-outline" size={20} color="#94A3B8" />
              </TouchableOpacity>
            </View>
          )}

          {/* Liste des joueurs à convoquer */}
          {selectedAsso && (
            <>
              <Text style={styles.playersLabel}>Joueurs convoqués</Text>
              {assoPlayers.length === 0 ? (
                <Text style={{ color: '#64748B' }}>Aucun joueur dans ce club pour le moment.</Text>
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
                      <Text style={{ color: isSelected ? 'white' : '#94A3B8' }}>{p.prenom} {p.nom}</Text>
                    </TouchableOpacity>
                  );
                })
              )}
            </>
          )}

          <TouchableOpacity style={styles.publishBtn} onPress={handleCreate} disabled={loading}>
            {loading ? <ActivityIndicator color="white" /> : <Text style={styles.publishText}>Créer l'évènement</Text>}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={showCalendarModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.calendarModal}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => changeMonth('previous')}><Ionicons name="chevron-back" size={26} color="white" /></TouchableOpacity>
              <Text style={styles.modalTitle}>{getMonthLabel(calendarDate)}</Text>
              <TouchableOpacity onPress={() => changeMonth('next')}><Ionicons name="chevron-forward" size={26} color="white" /></TouchableOpacity>
            </View>
            <View style={styles.weekDaysRow}>
              {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((day, index) => <Text key={`${day}-${index}`} style={styles.weekDayText}>{day}</Text>)}
            </View>
            <View style={styles.calendarGrid}>
              {calendarDays.map((day, index) => (
                <TouchableOpacity
                  key={index}
                  style={[styles.calendarDay, day ? { borderRadius: 21 } : null]}
                  disabled={!day}
                  onPress={() => { if (day) selectDate(day); }}
                >
                  <Text style={[styles.calendarDayText, !day ? styles.calendarDayTextEmpty : null]}>{day || ''}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity style={styles.cancelModalBtn} onPress={() => setShowCalendarModal(false)}>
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
              <TouchableOpacity style={styles.modalSecondaryBtn} onPress={() => setShowTimeModal(false)}><Text style={styles.modalSecondaryText}>Annuler</Text></TouchableOpacity>
              <TouchableOpacity style={styles.modalPrimaryBtn} onPress={confirmTime}><Text style={styles.modalPrimaryText}>Valider</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={showDurationModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.pickerModal}>
            <Text style={styles.modalTitle}>Sélectionner la durée</Text>
            <View style={styles.pickerRow}>
              {renderPickerColumn(durationHours, selectedDurationHour, setSelectedDurationHour, ' h')}
              {renderPickerColumn(durationMinutes, selectedDurationMinute, setSelectedDurationMinute, ' min')}
            </View>
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalSecondaryBtn} onPress={() => setShowDurationModal(false)}><Text style={styles.modalSecondaryText}>Annuler</Text></TouchableOpacity>
              <TouchableOpacity style={styles.modalPrimaryBtn} onPress={confirmDuration}><Text style={styles.modalPrimaryText}>Valider</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1120' },
  keyboardContainer: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#1E293B' },
  backBtn: { padding: 5, marginRight: 15 },
  title: { fontSize: 20, fontWeight: 'bold', color: 'white', flex: 1 },
  form: { padding: 20, paddingBottom: 130 },
  label: { color: '#ffffff', fontSize: 15, marginBottom: 6, marginTop: 6 },
  
  recurrentToggle: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E293B', padding: 15, borderRadius: 12, borderWidth: 1, borderColor: '#334155', marginBottom: 15, marginTop: 5 },
  recurrentBox: { backgroundColor: '#0B1120', padding: 15, borderRadius: 12, borderWidth: 1, borderColor: '#334155', marginBottom: 20, borderLeftWidth: 4, borderLeftColor: '#00C9A7' },
  
  lockedAssoBox: { backgroundColor: '#00C9A715', padding: 14, borderRadius: 12, marginBottom: 20, borderWidth: 1, borderColor: '#00C9A750' },
  lockedLabel: { color: '#94A3B8', fontSize: 12, marginBottom: 5 },
  lockedAssoName: { color: '#00C9A7', fontSize: 18, fontWeight: 'bold' },
  assoScroll: { marginBottom: 14, flexGrow: 0 },
  chip: { backgroundColor: '#1E293B', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, marginRight: 10, borderWidth: 1, borderColor: '#334155' },
  chipActive: { backgroundColor: '#3B82F6', borderColor: '#3B82F6' },
  chipText: { color: '#94A3B8', fontWeight: 'bold' },
  chipTextActive: { color: 'white' },
  input: { backgroundColor: '#1E293B', color: 'white', padding: 15, borderRadius: 12, borderWidth: 1, borderColor: '#334155', marginBottom: 25 },
  selectInput: { backgroundColor: '#1E293B', padding: 15, borderRadius: 12, borderWidth: 1, borderColor: '#334155', marginBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  selectInputText: { color: 'white', fontSize: 15, fontWeight: '500' },
  placeholderText: { color: '#64748B', fontWeight: '400' },
  dropdown: { backgroundColor: '#1E293B', borderRadius: 12, borderWidth: 1, borderColor: '#334155', marginTop: -6, marginBottom: 12, overflow: 'hidden' },
  dropdownItem: { padding: 15, borderBottomWidth: 1, borderBottomColor: '#334155' },
  dropdownText: { color: 'white', fontSize: 15, fontWeight: '600' },
  
  playersLabel: { color: '#00C9A7', fontWeight: 'bold', marginBottom: 8, marginTop: 5 },
  player: { flexDirection: 'row', alignItems: 'center', padding: 15, backgroundColor: '#1E293B', borderRadius: 10, marginTop: 5, borderWidth: 1, borderColor: '#334155' },
  playerActive: { borderColor: '#00C9A7', backgroundColor: '#00C9A720' },
  
  publishBtn: { backgroundColor: '#3B82F6', padding: 20, borderRadius: 15, alignItems: 'center', marginTop: 30 },
  publishText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  calendarModal: { width: '100%', backgroundColor: '#1E293B', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: '#334155' },
  pickerModal: { width: '100%', backgroundColor: '#1E293B', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: '#334155' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { color: 'white', fontSize: 18, fontWeight: 'bold', textAlign: 'center', textTransform: 'capitalize' },
  weekDaysRow: { flexDirection: 'row', marginTop: 20, marginBottom: 8 },
  weekDayText: { flex: 1, color: '#94A3B8', textAlign: 'center', fontWeight: 'bold', fontSize: 12 },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calendarDay: { width: `${100 / 7}%`, height: 42, alignItems: 'center', justifyContent: 'center', marginVertical: 3 },
  calendarDayText: { color: 'white', fontWeight: 'bold' },
  calendarDayTextEmpty: { color: 'transparent' },
  cancelModalBtn: { marginTop: 15, padding: 15, alignItems: 'center' },
  cancelModalText: { color: '#94A3B8', fontWeight: 'bold' },
  pickerRow: { flexDirection: 'row', gap: 15, marginTop: 25, marginBottom: 20 },
  pickerColumn: { flex: 1, maxHeight: 230, backgroundColor: '#0B1120', borderRadius: 18, borderWidth: 1, borderColor: '#334155' },
  pickerColumnContent: { paddingVertical: 12 },
  pickerItem: { height: 45, alignItems: 'center', justifyContent: 'center', marginHorizontal: 10, borderRadius: 12 },
  pickerItemActive: { backgroundColor: '#00C9A7' },
  pickerItemText: { color: '#94A3B8', fontSize: 18, fontWeight: 'bold' },
  pickerItemTextActive: { color: 'white' },
  modalActions: { flexDirection: 'row', gap: 10 },
  modalSecondaryBtn: { flex: 1, backgroundColor: '#0B1120', padding: 15, borderRadius: 14, alignItems: 'center', borderWidth: 1, borderColor: '#334155' },
  modalPrimaryBtn: { flex: 1, backgroundColor: '#00C9A7', padding: 15, borderRadius: 14, alignItems: 'center' },
  modalSecondaryText: { color: '#94A3B8', fontWeight: 'bold' },
  modalPrimaryText: { color: 'white', fontWeight: 'bold' }
});