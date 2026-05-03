import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  LayoutAnimation,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  UIManager,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth, db } from '../firebase/firebaseConfig';

export default function ChatScreen() {
  const { assoId, assoNom } = useLocalSearchParams();

  const [messages, setMessages] = useState<any[]>([]);
  const [inputText, setInputText] = useState('');
  const [currentUserName, setCurrentUserName] = useState('Utilisateur');
  const [inputInnerHeight, setInputInnerHeight] = useState(20);
  const [inputWidth, setInputWidth] = useState(0);

  const flatListRef = useRef<FlatList<any>>(null);

  const INPUT_LINE_HEIGHT = 20;
  const INPUT_VERTICAL_PADDING = 12;
  const MIN_INPUT_LINES = 1;
  const MAX_INPUT_LINES = 5;

  const MIN_INPUT_INNER_HEIGHT = INPUT_LINE_HEIGHT * MIN_INPUT_LINES;
  const MAX_INPUT_INNER_HEIGHT = INPUT_LINE_HEIGHT * MAX_INPUT_LINES;

  const APPROX_CHAR_WIDTH = Platform.OS === 'web' ? 7.5 : 7;

  // Avant : 32
  // Maintenant : 29 pour mieux coller à l'affichage téléphone
  const MESSAGE_MAX_CHARS_PER_LINE = 29;

  const inputBoxHeight =
    Math.min(
      Math.max(inputInnerHeight, MIN_INPUT_INNER_HEIGHT),
      MAX_INPUT_INNER_HEIGHT
    ) +
    INPUT_VERTICAL_PADDING * 2;

  useEffect(() => {
    if (
      Platform.OS === 'android' &&
      UIManager.setLayoutAnimationEnabledExperimental
    ) {
      UIManager.setLayoutAnimationEnabledExperimental(true);
    }
  }, []);

  const animateInputHeightChange = () => {
    LayoutAnimation.configureNext({
      duration: 120,
      update: {
        type: LayoutAnimation.Types.easeInEaseOut,
      },
      create: {
        type: LayoutAnimation.Types.easeInEaseOut,
        property: LayoutAnimation.Properties.opacity,
      },
      delete: {
        type: LayoutAnimation.Types.easeInEaseOut,
        property: LayoutAnimation.Properties.opacity,
      },
    });
  };

  const setSmoothInputInnerHeight = (height: number) => {
    setInputInnerHeight(previousHeight => {
      if (previousHeight !== height) {
        animateInputHeightChange();
      }

      return height;
    });
  };

  const scrollToBottom = (animated = false) => {
    requestAnimationFrame(() => {
      flatListRef.current?.scrollToEnd({ animated });
    });

    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated });
    }, 150);

    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated });
    }, 350);
  };

  const getDisplayName = (data: any) => {
    const nom = data?.nom || '';
    const prenom = data?.prenom || '';

    if (nom && prenom) return `${nom} ${prenom}`;
    if (prenom) return prenom;
    if (nom) return nom;

    return 'Utilisateur';
  };

  useEffect(() => {
    const loadCurrentUserName = async () => {
      const currentUser = auth.currentUser;
      if (!currentUser) return;

      try {
        const userDoc = await getDoc(doc(db, 'users', currentUser.uid));

        if (userDoc.exists()) {
          setCurrentUserName(getDisplayName(userDoc.data()));
        }
      } catch (error) {
        console.log('Erreur récupération utilisateur :', error);
      }
    };

    loadCurrentUserName();
  }, []);

  const getMessageDate = (message: any) => {
    if (!message?.createdAt) return null;

    if (message.createdAt?.toDate) return message.createdAt.toDate();

    if (message.createdAt instanceof Date) return message.createdAt;

    if (typeof message.createdAt === 'string') {
      const date = new Date(message.createdAt);
      if (!isNaN(date.getTime())) return date;
    }

    if (typeof message.createdAt === 'number') {
      return new Date(message.createdAt);
    }

    return null;
  };

  const formatHour = (message: any) => {
    const date = getMessageDate(message);
    if (!date) return '--:--';

    return date.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDay = (message: any) => {
    const date = getMessageDate(message);
    if (!date) return 'Date inconnue';

    const today = new Date();
    const yesterday = new Date();

    yesterday.setDate(today.getDate() - 1);

    if (date.toDateString() === today.toDateString()) return "Aujourd'hui";
    if (date.toDateString() === yesterday.toDateString()) return 'Hier';

    return date.toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const shouldShowDay = (index: number, currentMessages: any[]) => {
    if (index === 0) return true;

    const currentDate = getMessageDate(currentMessages[index]);
    const previousDate = getMessageDate(currentMessages[index - 1]);

    if (!currentDate || !previousDate) return true;

    return currentDate.toDateString() !== previousDate.toDateString();
  };

  useEffect(() => {
    if (!assoId) return;

    const q = query(
      collection(db, 'messages'),
      where('assoId', '==', String(assoId))
    );

    const unsubscribe = onSnapshot(
      q,
      async snapshot => {
        const messagesFromFirebase = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        }));

        messagesFromFirebase.sort((a: any, b: any) => {
          const dateA = getMessageDate(a)?.getTime() || 0;
          const dateB = getMessageDate(b)?.getTime() || 0;
          return dateA - dateB;
        });

        const userIds = [
          ...new Set(
            messagesFromFirebase
              .map((message: any) => message.userId)
              .filter(Boolean)
          ),
        ];

        const usersMap: any = {};

        await Promise.all(
          userIds.map(async userId => {
            try {
              const userDoc = await getDoc(doc(db, 'users', String(userId)));

              if (userDoc.exists()) {
                usersMap[userId] = getDisplayName(userDoc.data());
              } else {
                usersMap[userId] = 'Utilisateur';
              }
            } catch (error) {
              console.log('Erreur récupération nom utilisateur :', error);
              usersMap[userId] = 'Utilisateur';
            }
          })
        );

        const messagesWithNames = messagesFromFirebase.map((message: any) => ({
          ...message,
          userName:
            usersMap[message.userId] ||
            message.userName ||
            'Utilisateur',
        }));

        setMessages(messagesWithNames);
      },
      error => {
        console.log('Erreur lecture messages :', error);
        Alert.alert(
          'Erreur',
          "Impossible de récupérer les messages. Vérifie tes règles Firestore."
        );
      }
    );

    return () => unsubscribe();
  }, [assoId]);

  useEffect(() => {
    if (messages.length > 0) {
      scrollToBottom(false);
    }
  }, [messages.length]);

  const getEstimatedInputLineCount = (text: string) => {
    if (!text) return 1;

    const availableWidth = inputWidth > 0 ? inputWidth : 220;
    const estimatedCharsPerLine = Math.max(
      1,
      Math.floor(availableWidth / APPROX_CHAR_WIDTH)
    );

    const lines = text.split('\n');

    return lines.reduce((total, line) => {
      if (line.length === 0) return total + 1;

      return total + Math.ceil(line.length / estimatedCharsPerLine);
    }, 0);
  };

  const updateInputHeight = (text: string, contentHeight?: number) => {
    const estimatedLineCount = getEstimatedInputLineCount(text);
    const estimatedHeight = estimatedLineCount * INPUT_LINE_HEIGHT;

    const nextHeight = Math.max(
      estimatedHeight,
      contentHeight || MIN_INPUT_INNER_HEIGHT,
      MIN_INPUT_INNER_HEIGHT
    );

    const limitedHeight = Math.min(nextHeight, MAX_INPUT_INNER_HEIGHT);

    setSmoothInputInnerHeight(limitedHeight);
  };

  const handleChangeText = (text: string) => {
    setInputText(text);

    if (text.length === 0) {
      setSmoothInputInnerHeight(MIN_INPUT_INNER_HEIGHT);
      return;
    }

    updateInputHeight(text);
  };

  const handleInputContentSizeChange = (height: number) => {
    const cleanHeight = Math.ceil(height);

    updateInputHeight(inputText, cleanHeight);
  };

  const wrapLongLine = (line: string, maxChars: number) => {
    if (line.length <= maxChars) return line;

    const words = line.split(' ');
    const wrappedLines: string[] = [];
    let currentLine = '';

    words.forEach(word => {
      if (word.length > maxChars) {
        if (currentLine.length > 0) {
          wrappedLines.push(currentLine);
          currentLine = '';
        }

        for (let i = 0; i < word.length; i += maxChars) {
          wrappedLines.push(word.slice(i, i + maxChars));
        }

        return;
      }

      const nextLine = currentLine.length > 0 ? `${currentLine} ${word}` : word;

      if (nextLine.length > maxChars) {
        wrappedLines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = nextLine;
      }
    });

    if (currentLine.length > 0) {
      wrappedLines.push(currentLine);
    }

    return wrappedLines.join('\n');
  };

  const formatMessageWithAutomaticLineBreaks = (text: string) => {
    return String(text)
      .split('\n')
      .map(line => wrapLongLine(line, MESSAGE_MAX_CHARS_PER_LINE))
      .join('\n');
  };

  const sendMessage = async () => {
    const text = inputText;

    if (text.trim() === '') return;

    const currentUser = auth.currentUser;

    if (!currentUser) {
      Alert.alert('Erreur', 'Tu dois être connecté pour envoyer un message.');
      return;
    }

    setInputText('');
    setSmoothInputInnerHeight(MIN_INPUT_INNER_HEIGHT);

    const temporaryMessage = {
      id: `temp-${Date.now()}`,
      assoId: String(assoId),
      text,
      userId: currentUser.uid,
      userName: currentUserName,
      createdAt: new Date(),
      temporary: true,
    };

    setMessages(previousMessages => [...previousMessages, temporaryMessage]);

    setTimeout(() => {
      scrollToBottom(true);
    }, 100);

    try {
      await addDoc(collection(db, 'messages'), {
        assoId: String(assoId),
        text,
        userId: currentUser.uid,
        userName: currentUserName,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      console.log('Erreur envoi message :', error);
      Alert.alert('Erreur', "Le message n'a pas pu être envoyé.");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>

        <Text style={styles.title}>Chat : {assoNom}</Text>
      </View>

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.messagesContainer}
        keyboardShouldPersistTaps="handled"
        onLayout={() => {
          scrollToBottom(false);
        }}
        onContentSizeChange={() => {
          scrollToBottom(false);
        }}
        renderItem={({ item, index }) => {
          const isMe = item.userId === auth.currentUser?.uid;

          return (
            <View>
              {shouldShowDay(index, messages) && (
                <View style={styles.dayContainer}>
                  <Text style={styles.dayText}>{formatDay(item)}</Text>
                </View>
              )}

              <View
                style={[
                  styles.messageBlock,
                  isMe ? styles.messageBlockMe : styles.messageBlockOther,
                ]}
              >
                <View
                  style={[
                    styles.msgBubble,
                    isMe ? styles.msgMe : styles.msgOther,
                    item.temporary && styles.temporaryMessage,
                  ]}
                >
                  {!isMe && (
                    <Text style={styles.senderName}>
                      {item.userName || 'Utilisateur'}
                    </Text>
                  )}

                  <Text style={styles.messageText}>
                    {formatMessageWithAutomaticLineBreaks(item.text)}
                  </Text>
                </View>

                <Text
                  style={[
                    styles.hourText,
                    isMe ? styles.hourTextMe : styles.hourTextOther,
                  ]}
                >
                  {formatHour(item)}
                </Text>
              </View>
            </View>
          );
        }}
      />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.inputArea}>
          <View
            style={[
              styles.inputBox,
              {
                height: inputBoxHeight,
              },
            ]}
            onLayout={event => {
              setInputWidth(event.nativeEvent.layout.width - 30);
            }}
          >
            <TextInput
              style={[
                styles.input,
                {
                  height: Math.min(
                    Math.max(inputInnerHeight, MIN_INPUT_INNER_HEIGHT),
                    MAX_INPUT_INNER_HEIGHT
                  ),
                },
              ]}
              value={inputText}
              onChangeText={handleChangeText}
              placeholder="Écris un message..."
              placeholderTextColor="#94A3B8"
              multiline={true}
              numberOfLines={1}
              scrollEnabled={inputInnerHeight >= MAX_INPUT_INNER_HEIGHT}
              textAlignVertical="top"
              returnKeyType="default"
              blurOnSubmit={false}
              onContentSizeChange={event => {
                handleInputContentSizeChange(
                  event.nativeEvent.contentSize.height
                );
              }}
            />
          </View>

          <TouchableOpacity style={styles.sendBtn} onPress={sendMessage}>
            <Ionicons name="send" size={20} color="white" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B1120',
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },

  backButton: {
    padding: 5,
  },

  title: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 15,
  },

  messagesContainer: {
    padding: 15,
    paddingBottom: 20,
  },

  dayContainer: {
    alignItems: 'center',
    marginVertical: 15,
  },

  dayText: {
    color: '#94A3B8',
    backgroundColor: '#1E293B',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    fontSize: 12,
    overflow: 'hidden',
    textTransform: 'capitalize',
  },

  messageBlock: {
    maxWidth: '78%',
    marginBottom: 10,
  },

  messageBlockMe: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },

  messageBlockOther: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
  },

  msgBubble: {
    padding: 15,
    borderRadius: 15,
  },

  msgMe: {
    backgroundColor: '#00C9A7',
  },

  msgOther: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
  },

  temporaryMessage: {
    opacity: 0.7,
  },

  senderName: {
    color: '#E2E8F0',
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 5,
  },

  messageText: {
    color: 'white',
    fontSize: 14,
    lineHeight: 20,
    flexShrink: 1,
    flexWrap: 'wrap',
  },

  hourText: {
    color: '#64748B',
    fontSize: 10,
    marginTop: 4,
  },

  hourTextMe: {
    textAlign: 'right',
    marginRight: 5,
  },

  hourTextOther: {
    textAlign: 'left',
    marginLeft: 5,
  },

  inputArea: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: '#0B1120',
  },

  inputBox: {
    flex: 1,
    backgroundColor: '#1E293B',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#334155',
    paddingHorizontal: 15,
    paddingTop: 12,
    paddingBottom: 12,
  },

  input: {
    width: '100%',
    color: 'white',
    fontSize: 14,
    lineHeight: 20,
    paddingTop: 0,
    paddingBottom: 0,
    paddingHorizontal: 0,
    margin: 0,
    includeFontPadding: false,
  },

  sendBtn: {
    backgroundColor: '#00C9A7',
    width: 45,
    height: 45,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
});