import React, { useState, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '@/context/LanguageContext';
import { Send, MessageCircle, HelpCircle } from 'lucide-react-native';
import { Colors, Fonts, Radii } from '@/constants/theme';

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
}

interface FAQItem {
  id: string;
  question: string;
  answer: string;
  questionAm: string;
  answerAm: string;
}

const FAQ_DATA: FAQItem[] = [
  {
    id: '1',
    question: 'How do I place an order?',
    questionAm: 'ትዕዛዝ እንዴት ልሰጥ?',
    answer: 'Select a service category (Laundry, Car Wash, Home Cleaning, etc.), choose your preferred provider or let us assign one, select the items/services you need, add them to cart, and proceed to checkout. You can pay via Chapa or cash on delivery.',
    answerAm: 'የአገልግሎት ምድብ ይምረጡ (ማጠቢያ፣ የመኪና ጠበብ፣ የቤት ማጽዳት፣ ወዘተ)፣ የሚወደዱትን አቅራቢ ይምረጡ ወይም እኛ እንመድብልዎ፣ የሚፈልጉትን እቃዎች/አገልግሎቶች ይምረጡ፣ ወደ ጋር ይጨምሩ፣ እና ወደ ክፍያ ይሂዱ። በChapa ወይም በክፍያ ጊዜ ጥሬ ገንዘብ መክፈል ይችላሉ።',
  },
  {
    id: '2',
    question: 'What are the delivery options?',
    questionAm: 'የማድረስ ምርጫዎቹ ምንድን ናቸው?',
    answer: 'We offer pickup and delivery services for laundry and most cleaning services. Our drivers will collect your items and return them cleaned at your preferred time. You can track your order status in real-time.',
    answerAm: 'ለማጠቢያ እና ለብዙዎቹ የማጽዳት አገልግሎቶች መረብ መወሰድ እና ማድረስ እናቀርባለን። ዘሮቻችን እቃዎችዎን ይወስዳሉ እና በሚፈልጉት ጊዜ በማጽዳት ይመልሳሉ። የትዕዛዝዎን ሁኔታ በእውነተኛ ጊዜ መከታተል ይችላሉ።',
  },
  {
    id: '3',
    question: 'How long does laundry take?',
    questionAm: 'ማጠቢያ ምን ያህል ጊዜ ይወስዳል?',
    answer: 'Standard laundry service takes 24-48 hours. Express service is available for same-day delivery with premium providers. The exact time depends on the provider and service type you select.',
    answerAm: 'መደበኛ የማጠቢያ አገልግሎት 24-48 ሰዓታት ይወስዳል። ከፕሪሚየም አቅራቢዎች ጋር በአንደኛው ቀን ማድረስ የሚያስችል ፈጣን አገልግሎት ይገኛል። ትክክለኛው ጊዜ የሚወሰደው በምትመርጡት አቅራቢ እና በአገልግሎት አይነት ነው።',
  },
  {
    id: '4',
    question: 'What payment methods are accepted?',
    questionAm: 'ምን አይነት የክፍያ ዘዴዎች ይቀበላሉ?',
    answer: 'We accept payments through Chapa (Telebirr, CBE Birr, Amole, etc.) for secure online transactions. Cash on delivery is also available for most services.',
    answerAm: 'ለደህና የመስመር ላይ ግብይቶች በChapa (Telebirr፣ CBE Birr፣ Amole፣ ወዘተ) መክፈል እንቀበላለን። ለብዙዎቹ አገልግሎቶች በክፍያ ጊዜ ጥሬ ገንዘብ መክፈል ይገኛል።',
  },
  {
    id: '5',
    question: 'How do I track my order?',
    questionAm: 'ትዕዛዜን እንዴት መከታተል እችላለሁ?',
    answer: 'Go to the Orders tab to see all your active and past orders. Each order shows real-time status: pending, assigned, in progress, ready for pickup, out for delivery, and completed.',
    answerAm: 'የእርስዎን ንቁ እና ያለፉ ትዕዛዞች ለማየት ወደ ትዕዛዞች ትር ይሂዱ። እያንዳንዱ ትዕዛዝ በእውነተኛ ጊዜ ሁኔታ ያሳያል፡ የቆየ፣ የተመደበ፣ በሂደት ላይ፣ ለመረብ ዝግጁ፣ ለማድረስ ወጥቷል፣ እና ተጠናቋል።',
  },
  {
    id: '6',
    question: 'Can I schedule a service for later?',
    questionAm: 'አገልግሎት ለኋላ ጊዜ መያዝ እችላለሁ?',
    answer: 'Yes! When placing an order, you can select your preferred pickup/delivery date and time. Our system will match you with available providers for your chosen slot.',
    answerAm: 'አዎ! ሲሰሩ ምርጥዎ የሆነውን የመረብ/ማድረስ ቀን እና ሰዓት መምረጥ ይችላሉ። ስርዓታችን ከዚህ ሰዓት ጋር የሚስማሙ አቅራቢዎች ያስተናግድዎታል።',
  },
  {
    id: '7',
    question: 'What if I\'m not satisfied with the service?',
    questionAm: 'ከአገልግሎቱ አልተደሰትኩም?',
    answer: 'Customer satisfaction is our priority. If you\'re not happy with the service, please report within 24 hours through this chat or contact our support team. We offer re-service or refunds based on the issue.',
    answerAm: 'የደንበኛ ደስታ ቅድሚያችን ነው። ከአገልግሎቱ ካልተደሰቱ፣ እባክዎ በ24 ሰዓታት ውስጥ በዚህ ቻት ያስታውቁን ወይም የድጋፍ ቡድናችንን ያግኙ። በችግሩ መሰረት እንደገና አገልግሎት ወይም ተመላሽ ገንዘብ እናቀርባለን።',
  },
  {
    id: '8',
    question: 'Are the cleaning products safe?',
    questionAm: 'የማጽዳት ቁሳቁሶች ደህናኛ ናቸው?',
    answer: 'Yes, our premium providers use eco-friendly and safe cleaning products. For specialized requirements (baby-safe, hypoallergenic), please mention in the order notes.',
    answerAm: 'አዎ፣ የእኛ ፕሪሚየም አቅራቢዎች የአካባቢ ወዳድ እና ደህናኛ የማጽዳት ቁሳቁሶችን ይጠቀማሉ። ልዩ ፍላጎቶች (ለህጻናት ደህናኛ፣ ከአለርጂ ነፃ)፣ እባክዎ በትዕዛዝ ማስታወሻዎች ውስጥ ያስታውቁ።',
  },
];

const WELCOME_MESSAGE_EN = 'Hello! Welcome to WashLink Support. Ask a question below or open the FAQ list.';
const WELCOME_MESSAGE_AM = 'ሰላም! ወደ WashLink ድጋፍ እንኳን በደህና መጡ። ጥያቄዎን ከታች ይጻፉ ወይም FAQ ይመልከቱ።';

export default function ChatScreen() {
  const { language } = useLanguage();
  const isAmharic = language === 'am';

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      text: isAmharic ? WELCOME_MESSAGE_AM : WELCOME_MESSAGE_EN,
      isUser: false,
      timestamp: new Date(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [showFAQ, setShowFAQ] = useState(false);
  const [expandedFAQ, setExpandedFAQ] = useState<string | null>(null);
  const flatListRef = useRef<FlatList>(null);

  const faqData = useMemo(() => {
    return FAQ_DATA.map((faq) => ({
      id: faq.id,
      question: isAmharic ? faq.questionAm : faq.question,
      answer: isAmharic ? faq.answerAm : faq.answer,
    }));
  }, [isAmharic]);

  const handleSend = () => {
    if (!inputText.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputText.trim(),
      isUser: true,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText('');

    setTimeout(() => {
      const botResponse = getBotResponse(userMessage.text, isAmharic);
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: botResponse,
        isUser: false,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, botMessage]);
    }, 600);
  };

  const getBotResponse = (userText: string, isAm: boolean): string => {
    const lowerText = userText.toLowerCase();

    if (lowerText.includes('order') || lowerText.includes('place') || lowerText.includes('how do i')) {
      return isAm
        ? 'ትዕዛዝ ለመስጠት፡ 1) የአገልግሎት ምድብ ይምረጡ፣ 2) አቅራቢ ይምረጡ ወይም እኛ እንመድብልዎ፣ 3) እቃዎችን ወደ ጋር ይጨምሩ፣ 4) ይክፍሉ።'
        : 'To place an order: 1) Select a service category, 2) Choose a provider or let us assign one, 3) Add items to cart, 4) Checkout and pay.';
    }
    if (lowerText.includes('price') || lowerText.includes('cost') || lowerText.includes('how much') || lowerText.includes('ዋጋ')) {
      return isAm
        ? 'ዋጋዎች በአገልግሎት አይነት እና አቅራቢ ይለያያሉ። ዝርዝር ዋጋ ለማየት መተግበሪያውን ይመልከቱ።'
        : 'Prices vary by service type and provider. Check the category and provider list on Home for exact ETB pricing.';
    }
    if (lowerText.includes('delivery') || lowerText.includes('pickup') || lowerText.includes('time') || lowerText.includes('ማድረስ')) {
      return isAm
        ? 'መደበኛ ማድረስ 24-48 ሰዓታት ይወስዳል። ለሁሉም ትዕዛዞች በእውነተኛ ጊዜ መከታተያ ያገኛሉ።'
        : 'Standard delivery is 24-48 hours. Express same-day service is available with select providers.';
    }
    if (lowerText.includes('pay') || lowerText.includes('payment') || lowerText.includes('ክፍያ')) {
      return isAm
        ? 'ለመስመር ላይ ክፍያዎች Chapa (Telebirr፣ CBE Birr፣ Amole) እና በክፍያ ጊዜ ጥሬ ገንዘብ እንቀበላለን።'
        : 'We accept Chapa (Telebirr, CBE Birr, Amole) for online payments and cash on delivery.';
    }
    if (lowerText.includes('cancel') || lowerText.includes('refund') || lowerText.includes('መሰረዝ')) {
      return isAm
        ? 'ትዕዛዞችን ከአቅራቢ ከመቀበላቸው በፊት መሰረዝ ይችላሉ። ተመላሽ ገንዘቦች በ3-5 የስራ ቀናት ውስጥ ይሰራሉ።'
        : 'You can cancel orders before they are accepted by a provider. Refunds are processed within 3-5 business days.';
    }
    if (lowerText.includes('help') || lowerText.includes('support') || lowerText.includes('contact') || lowerText.includes('እርዳታ')) {
      return isAm
        ? 'ለአስቸኳይ እርዳታ 9008 ይደውሉ ወይም Telegram bot @WashLinkBot ይጠቀሙ።'
        : 'For immediate help, call 9008 or message @WashLinkBot on Telegram (Mon-Sat, 8AM-8PM).';
    }

    return isAm
      ? 'ለመልእክትዎ እናመሰግናለን! ለዝርዝር እርዳታ FAQ ይመልከቱ ወይም 9008 ይደውሉ።'
      : 'Thanks for your message. Check the FAQ toggle above or call 9008 for direct support.';
  };

  const renderMessage = ({ item }: { item: Message }) => (
    <View style={[styles.messageRow, item.isUser ? styles.userRow : styles.botRow]}>
      {!item.isUser && (
        <View style={styles.avatar}>
          <MessageCircle size={15} color={Colors.white} />
        </View>
      )}
      <View style={[styles.messageBubble, item.isUser ? styles.userBubble : styles.botBubble]}>
        <Text style={[styles.messageText, item.isUser ? styles.userText : styles.botText]}>
          {item.text}
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="dark" backgroundColor={Colors.surface} />

      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>{isAmharic ? 'የWashLink ድጋፍ' : 'Support'}</Text>
          <Text style={styles.headerSubtitle}>
            {isAmharic ? 'ፈጣን መልስ እና FAQ' : 'Quick answers & FAQ'}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.faqToggleButton, showFAQ && styles.faqToggleButtonActive]}
          onPress={() => setShowFAQ(!showFAQ)}
          activeOpacity={0.8}
        >
          <HelpCircle size={16} color={showFAQ ? Colors.white : Colors.brand} />
          <Text style={[styles.faqToggleText, showFAQ && styles.faqToggleTextActive]}>FAQ</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        {showFAQ && (
          <View style={styles.faqSection}>
            <ScrollView style={styles.faqList} showsVerticalScrollIndicator={false}>
              {faqData.map((faq) => (
                <TouchableOpacity
                  key={faq.id}
                  style={styles.faqItem}
                  onPress={() => setExpandedFAQ(expandedFAQ === faq.id ? null : faq.id)}
                  activeOpacity={0.75}
                >
                  <View style={styles.faqQuestionRow}>
                    <Text style={styles.faqQuestion}>{faq.question}</Text>
                    <Ionicons
                      name={expandedFAQ === faq.id ? 'chevron-up' : 'chevron-down'}
                      size={16}
                      color={Colors.brand}
                    />
                  </View>
                  {expandedFAQ === faq.id && <Text style={styles.faqAnswer}>{faq.answer}</Text>}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.messagesList}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        />

        <View style={styles.inputContainer}>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.input}
              placeholder={isAmharic ? 'መልእክትዎን ይጻፉ...' : 'Type your message...'}
              placeholderTextColor={Colors.subtle}
              value={inputText}
              onChangeText={setInputText}
              multiline
              maxLength={500}
            />
            <TouchableOpacity
              style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
              onPress={handleSend}
              disabled={!inputText.trim()}
              activeOpacity={0.85}
            >
              <Send size={18} color={Colors.white} />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.canvas },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    color: Colors.ink,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.muted,
    marginTop: 2,
  },
  faqToggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    backgroundColor: Colors.brandTint,
    borderWidth: 1,
    borderColor: Colors.brandBorder,
  },
  faqToggleButtonActive: {
    backgroundColor: Colors.brand,
    borderColor: Colors.brand,
  },
  faqToggleText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.brand,
  },
  faqToggleTextActive: {
    color: Colors.white,
  },
  keyboardView: { flex: 1 },
  messagesList: {
    padding: 16,
    paddingBottom: 12,
  },
  messageRow: {
    flexDirection: 'row',
    marginBottom: 12,
    alignItems: 'flex-end',
  },
  userRow: { justifyContent: 'flex-end' },
  botRow: { justifyContent: 'flex-start' },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.brand,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  messageBubble: {
    maxWidth: '78%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radii.lg,
  },
  userBubble: {
    backgroundColor: Colors.brand,
    borderBottomRightRadius: 4,
  },
  botBubble: {
    backgroundColor: Colors.surface,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  messageText: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  userText: { color: Colors.white },
  botText: { color: Colors.ink },
  faqSection: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingHorizontal: 16,
    paddingVertical: 10,
    maxHeight: 240,
  },
  faqList: {},
  faqItem: {
    backgroundColor: Colors.canvas,
    borderRadius: Radii.md,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  faqQuestionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  faqQuestion: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.ink,
    flex: 1,
    marginRight: 8,
  },
  faqAnswer: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.muted,
    marginTop: 8,
    lineHeight: 19,
  },
  inputContainer: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: Colors.canvas,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  input: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.ink,
    maxHeight: 100,
    paddingVertical: 8,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.brand,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
    marginBottom: 2,
  },
  sendButtonDisabled: {
    backgroundColor: Colors.borderStrong,
  },
});
