import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { ArrowLeft, Shield } from 'lucide-react-native';

const PrivacyPolicyScreen: React.FC = () => {
    return (
        <SafeAreaView style={styles.container}>
            <StatusBar style="light" backgroundColor="#10B981" />

            {/* Header */}
            <LinearGradient colors={['#10B981', '#3B82F6']} style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <ArrowLeft color="#ffffff" size={24} />
                </TouchableOpacity>
                <View style={styles.headerContent}>
                    <Shield color="#ffffff" size={32} />
                    <Text style={styles.headerTitle}>Privacy Policy</Text>
                </View>
            </LinearGradient>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>1. Information We Collect</Text>
                    <Text style={styles.sectionText}>
                        WashLink collects personal information including your name, phone number, email address,
                        and location data to provide our laundry services. We also collect order history and
                        payment information to process your transactions.
                    </Text>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>2. How We Use Your Information</Text>
                    <Text style={styles.sectionText}>
                        We use your information to:
                        {'\n'}• Process and deliver your laundry orders
                        {'\n'}• Communicate order status and updates
                        {'\n'}• Improve our services
                        {'\n'}• Send promotional offers (with your consent)
                        {'\n'}• Ensure security and prevent fraud
                    </Text>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>3. Data Security</Text>
                    <Text style={styles.sectionText}>
                        We implement industry-standard security measures to protect your personal information.
                        Your payment information is encrypted and securely processed through trusted payment
                        gateways.
                    </Text>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>4. Information Sharing</Text>
                    <Text style={styles.sectionText}>
                        We do not sell your personal information. We may share your data with:
                        {'\n'}• Service providers who help us operate our platform
                        {'\n'}• Laundry service providers to fulfill your orders
                        {'\n'}• Delivery partners for pickup and delivery services
                        {'\n'}• Legal authorities when required by law
                    </Text>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>5. Your Rights</Text>
                    <Text style={styles.sectionText}>
                        You have the right to:
                        {'\n'}• Access your personal data
                        {'\n'}• Request correction of inaccurate data
                        {'\n'}• Request deletion of your account and data
                        {'\n'}• Opt-out of marketing communications
                        {'\n'}• Withdraw consent at any time
                    </Text>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>6. Cookies and Tracking</Text>
                    <Text style={styles.sectionText}>
                        We use cookies and similar technologies to enhance user experience, analyze app usage,
                        and deliver personalized content. You can manage cookie preferences in your device settings.
                    </Text>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>7. Children's Privacy</Text>
                    <Text style={styles.sectionText}>
                        Our services are not intended for users under 18 years of age. We do not knowingly
                        collect personal information from children.
                    </Text>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>8. Changes to Privacy Policy</Text>
                    <Text style={styles.sectionText}>
                        We may update this privacy policy from time to time. We will notify you of any
                        significant changes through the app or via email.
                    </Text>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>9. Contact Us</Text>
                    <Text style={styles.sectionText}>
                        For any privacy-related questions or concerns, please contact us:
                        {'\n'}• Phone: 9008
                        {'\n'}• Email: privacy@washlink.com
                        {'\n'}• Address: Addis Ababa, Ethiopia
                    </Text>
                </View>

                <View style={styles.lastUpdated}>
                    <Text style={styles.lastUpdatedText}>
                        Last Updated: January 2026
                    </Text>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f8fafc',
    },
    header: {
        paddingVertical: 20,
        paddingHorizontal: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 5,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    headerContent: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#ffffff',
        marginLeft: 12,
    },
    content: {
        flex: 1,
        paddingHorizontal: 16,
    },
    section: {
        marginTop: 24,
        backgroundColor: '#ffffff',
        borderRadius: 16,
        padding: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#111827',
        marginBottom: 12,
    },
    sectionText: {
        fontSize: 15,
        color: '#6B7280',
        lineHeight: 24,
    },
    lastUpdated: {
        alignItems: 'center',
        paddingVertical: 32,
    },
    lastUpdatedText: {
        fontSize: 14,
        color: '#9CA3AF',
        fontStyle: 'italic',
    },
});

export default PrivacyPolicyScreen;
