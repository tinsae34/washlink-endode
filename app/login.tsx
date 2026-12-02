import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { Phone, MessageCircle, User, Shield, CheckCircle as CheckCircle2, AlertCircle } from 'lucide-react-native';
import Animated, { FadeInRight, FadeOutLeft } from 'react-native-reanimated';
import { useAuth } from '@/context/AuthContext';
import { apiService } from '@/services/api';
import { Colors, Fonts, Gradients, Radii, TabularNums } from '@/constants/theme';

const LoginScreen: React.FC = () => {
  const [step, setStep] = useState<'phone' | 'otp' | 'name'>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [fullName, setFullName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [phoneValid, setPhoneValid] = useState(false);

  const { login } = useAuth();
  const otpRefs = useRef<(TextInput | null)[]>([]);

  useEffect(() => {
    const phoneRegex = /^(\+251|0)?[79]\d{8}$/;
    setPhoneValid(phoneRegex.test(phone));
  }, [phone]);

  useEffect(() => {
    if (error || success) {
      const timer = setTimeout(() => {
        setError('');
        setSuccess('');
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [error, success]);

  const handleSendOTP = async () => {
    if (!phoneValid) {
      setError('Please enter a valid Ethiopian phone number.');
      return;
    }

    setIsLoading(true);
    setError('');
    setSuccess('');

    const response = await apiService.requestOTP({ phone_number: phone });
    setIsLoading(false);

    if (response.data) {
      setSuccess('Verification code sent via SMS.');
      setStep('otp');
    } else {
      setError(response.error || 'Failed to send OTP. Please try again.');
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    if (value.length <= 1 && /^\d*$/.test(value)) {
      const newOtp = [...otp];
      newOtp[index] = value;
      setOtp(newOtp);
      if (value && index < otp.length - 1) {
        otpRefs.current[index + 1]?.focus();
      }
    }
  };

  const handleOtpKeyDown = (index: number, key: string) => {
    if (key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOTP = async () => {
    const otpString = otp.join('');
    if (otpString.length !== 6) {
      setError('Please enter the complete 6-digit code');
      return;
    }

    setIsLoading(true);
    setError('');

    const result = await login(phone, otpString);
    setIsLoading(false);

    if (result.success) {
      setSuccess('Verification successful.');
    } else {
      if (result.error?.toLowerCase().includes('full name')) {
        setStep('name');
        setError('Please provide your name to complete registration.');
      } else {
        setError(result.error || 'Invalid OTP. Please try again.');
      }
    }
  };

  const handleCompleteRegistration = async () => {
    if (fullName.trim().length < 2) {
      setError('Please enter a valid full name');
      return;
    }

    setIsLoading(true);
    setError('');

    const result = await login(phone, otp.join(''), fullName);
    setIsLoading(false);

    if (result.success) {
      setSuccess('Registration complete.');
    } else {
      setError(result.error || 'Registration failed. Please try again.');
    }
  };

  const renderPhoneStep = () => (
    <Animated.View entering={FadeInRight.duration(220)} exiting={FadeOutLeft.duration(180)} style={styles.stepContainer}>
      <View style={styles.brandHeader}>
        <View style={styles.logoFrame}>
          <Image
            source={require('../assets/icon.png')}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </View>
        <Text style={styles.title}>Sign in to WashLink</Text>
        <Text style={styles.subtitle}>Laundry, car wash, and home cleaning pickup in Addis Ababa.</Text>
      </View>

        <Text style={styles.fieldLabel}>Phone number</Text>
        <View style={[styles.inputContainer, phoneValid && styles.inputContainerValid]}>
          <Phone color={phoneValid ? Colors.brand : Colors.muted} size={18} style={styles.inputIcon} />
          <TextInput
            style={[styles.textInput, TabularNums]}
            placeholder="+251 9XX XXX XXX"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            autoFocus
            placeholderTextColor={Colors.subtle}
          />
          {phone ? (
            <View style={styles.validationIcon}>
              {phoneValid ? (
                <CheckCircle2 color={Colors.brand} size={18} />
              ) : (
                <AlertCircle color={Colors.danger} size={18} />
              )}
            </View>
          ) : null}
        </View>
        <Text style={[styles.helperText, phoneValid && styles.helperTextValid, phone && !phoneValid && styles.helperTextError]}>
          {phone ? (phoneValid ? 'Valid Ethiopian number' : 'Use format 09XXXXXXXX or +2519XXXXXXXX') : 'We will send a 6-digit SMS code'}
        </Text>

        <TouchableOpacity
          style={[styles.primaryButton, (!phoneValid || isLoading) && styles.primaryButtonDisabled]}
          onPress={handleSendOTP}
          disabled={isLoading || !phoneValid}
          activeOpacity={0.85}
        >
          {isLoading ? (
            <ActivityIndicator color={Colors.brand} />
          ) : (
            <Text style={[styles.buttonText, (!phoneValid || isLoading) && styles.buttonTextDisabled]}>Send Verification Code</Text>
          )}
        </TouchableOpacity>

      <View style={styles.trustRow}>
        <View style={styles.trustItem}>
          <Shield color="rgba(255, 255, 255, 0.85)" size={15} />
          <Text style={styles.trustText}>SMS-verified account</Text>
        </View>
        <View style={styles.trustItem}>
          <MessageCircle color="rgba(255, 255, 255, 0.85)" size={15} />
          <Text style={styles.trustText}>No password needed</Text>
        </View>
      </View>
    </Animated.View>
  );

  const renderOTPStep = () => (
    <Animated.View entering={FadeInRight.duration(220)} exiting={FadeOutLeft.duration(180)} style={styles.stepContainer}>
      <View style={styles.brandHeader}>
        <View style={styles.iconBadge}>
          <MessageCircle color={Colors.brand} size={28} />
        </View>
        <Text style={styles.title}>Enter 6-digit code</Text>
        <Text style={styles.subtitle}>
          Sent to <Text style={[styles.phoneHighlight, TabularNums]}>{phone}</Text>
        </Text>
      </View>

        <View style={styles.otpContainer}>
          {otp.map((digit, index) => (
            <TextInput
              key={index}
              ref={(el) => { otpRefs.current[index] = el; }}
              style={[styles.otpInput, TabularNums, digit ? styles.otpInputFilled : null]}
              value={digit}
              onChangeText={(text) => handleOtpChange(index, text)}
              onKeyPress={({ nativeEvent }) => handleOtpKeyDown(index, nativeEvent.key)}
              keyboardType="number-pad"
              maxLength={1}
              textAlign="center"
              textContentType="oneTimeCode"
              autoComplete="sms-otp"
            />
          ))}
        </View>

        <TouchableOpacity
          style={[styles.primaryButton, (otp.join('').length !== 6 || isLoading) && styles.primaryButtonDisabled]}
          onPress={handleVerifyOTP}
          disabled={isLoading || otp.join('').length !== 6}
          activeOpacity={0.85}
        >
          {isLoading ? (
            <ActivityIndicator color={Colors.brand} />
          ) : (
            <Text style={[styles.buttonText, (otp.join('').length !== 6 || isLoading) && styles.buttonTextDisabled]}>Verify & Continue</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setStep('phone')} disabled={isLoading} style={styles.secondaryButton}>
          <Text style={styles.secondaryButtonText}>Change phone number</Text>
        </TouchableOpacity>
    </Animated.View>
  );

  const renderNameStep = () => (
    <Animated.View entering={FadeInRight.duration(220)} exiting={FadeOutLeft.duration(180)} style={styles.stepContainer}>
      <View style={styles.brandHeader}>
        <View style={styles.iconBadge}>
          <User color={Colors.brand} size={28} />
        </View>
        <Text style={styles.title}>Your full name</Text>
        <Text style={styles.subtitle}>So drivers and providers know who to ask for at pickup.</Text>
      </View>

        <Text style={styles.fieldLabel}>Full name</Text>
        <View style={[styles.inputContainer, fullName.trim().length >= 2 && styles.inputContainerValid]}>
          <User color={fullName.trim().length >= 2 ? Colors.brand : Colors.muted} size={18} style={styles.inputIcon} />
          <TextInput
            style={styles.textInput}
            placeholder="e.g. Abebe Kebede"
            value={fullName}
            onChangeText={setFullName}
            autoFocus
            placeholderTextColor={Colors.subtle}
          />
        </View>

        <TouchableOpacity
          style={[styles.primaryButton, { marginTop: 16 }, (fullName.trim().length < 2 || isLoading) && styles.primaryButtonDisabled]}
          onPress={handleCompleteRegistration}
          disabled={isLoading || fullName.trim().length < 2}
          activeOpacity={0.85}
        >
          {isLoading ? (
            <ActivityIndicator color={Colors.brand} />
          ) : (
            <Text style={[styles.buttonText, (fullName.trim().length < 2 || isLoading) && styles.buttonTextDisabled]}>Complete Registration</Text>
          )}
        </TouchableOpacity>
    </Animated.View>
  );

  return (
    <LinearGradient
      colors={Gradients.brandHero}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.gradient}
    >
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" backgroundColor="#064E3B" />
        <KeyboardAvoidingView style={styles.keyboardContainer} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.content}>
            {step === 'phone' && renderPhoneStep()}
            {step === 'otp' && renderOTPStep()}
            {step === 'name' && renderNameStep()}

            {(error || success) ? (
              <View style={[styles.message, error ? styles.messageError : styles.messageSuccess]}>
                <Text style={[styles.messageText, error ? styles.messageTextError : styles.messageTextSuccess]}>
                  {error || success}
                </Text>
              </View>
            ) : null}

            <View style={styles.stepIndicator}>
              <View style={[styles.stepDot, step === 'phone' && styles.stepDotActive]} />
              <View style={[styles.stepLine, (step === 'otp' || step === 'name') && styles.stepLineActive]} />
              <View style={[styles.stepDot, step === 'otp' && styles.stepDotActive]} />
              <View style={[styles.stepLine, step === 'name' && styles.stepLineActive]} />
              <View style={[styles.stepDot, step === 'name' && styles.stepDotActive]} />
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  container: { flex: 1 },
  keyboardContainer: { flex: 1 },
  content: { flex: 1, justifyContent: 'center', paddingHorizontal: 20 },
  stepContainer: { width: '100%' },
  brandHeader: { marginBottom: 24 },
  logoFrame: {
    width: 64,
    height: 64,
    borderRadius: Radii.lg,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  logoImage: { width: 48, height: 48 },
  iconBadge: {
    width: 56,
    height: 56,
    borderRadius: Radii.lg,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 26,
    color: Colors.white,
    marginBottom: 6,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.85)',
    lineHeight: 22,
  },
  phoneHighlight: {
    fontFamily: Fonts.semiBold,
    color: Colors.white,
  },
  fieldLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.white,
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  inputContainerValid: {
    borderColor: '#A7F3D0',
  },
  inputIcon: { marginRight: 10 },
  textInput: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 16,
    color: Colors.ink,
    paddingVertical: 14,
  },
  validationIcon: { marginLeft: 8 },
  helperText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 8,
    marginBottom: 18,
  },
  helperTextValid: { color: '#A7F3D0' },
  helperTextError: { color: '#FECACA' },
  primaryButton: {
    width: '100%',
    backgroundColor: Colors.white,
    borderRadius: Radii.md,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonDisabled: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  buttonText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: '#064E3B',
  },
  buttonTextDisabled: {
    color: 'rgba(255, 255, 255, 0.75)',
  },
  trustRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    marginTop: 20,
  },
  trustItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  trustText: { fontFamily: Fonts.regular, fontSize: 12, color: 'rgba(255, 255, 255, 0.85)' },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    gap: 8,
  },
  otpInput: {
    flex: 1,
    height: 52,
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    textAlign: 'center',
    fontFamily: Fonts.bold,
    fontSize: 20,
    color: Colors.ink,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  otpInputFilled: {
    borderColor: '#A7F3D0',
  },
  secondaryButton: { marginTop: 14, paddingVertical: 8 },
  secondaryButtonText: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.white,
    textAlign: 'center',
  },
  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 28,
  },
  stepDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255, 255, 255, 0.35)' },
  stepDotActive: { backgroundColor: Colors.white, width: 20 },
  stepLine: { width: 24, height: 2, backgroundColor: 'rgba(255, 255, 255, 0.25)', marginHorizontal: 6 },
  stepLineActive: { backgroundColor: Colors.white },
  message: {
    marginTop: 16,
    padding: 12,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  messageError: { backgroundColor: Colors.dangerTint, borderColor: Colors.dangerBorder },
  messageSuccess: { backgroundColor: Colors.brandTint, borderColor: Colors.brandBorder },
  messageText: { fontFamily: Fonts.medium, fontSize: 13, textAlign: 'center' },
  messageTextError: { color: Colors.danger },
  messageTextSuccess: { color: Colors.brand },
});

export default LoginScreen;
