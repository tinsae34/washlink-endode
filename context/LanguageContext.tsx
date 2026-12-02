import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Import translation files
import enTranslations from '../locales/en.json';
import amTranslations from '../locales/am.json';
import tiTranslations from '../locales/ti.json';
import omTranslations from '../locales/om.json';
import soTranslations from '../locales/so.json';

export type Language = 'en' | 'am' | 'ti' | 'om' | 'so';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => Promise<void>;
  /** Nested keys like `common.search`. Optional `{{var}}` placeholders in JSON strings. */
  t: (key: string, vars?: Record<string, string | number>) => string;
  isRTL: boolean;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

interface LanguageProviderProps {
  children: ReactNode;
}

const LANGUAGE_STORAGE_KEY = 'enode-language';

// Translations loaded from JSON files
const translations: Record<Language, any> = {
  en: enTranslations,
  am: amTranslations,
  ti: tiTranslations,
  om: omTranslations,
  so: soTranslations,
};

export const LanguageProvider: React.FC<LanguageProviderProps> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>('en');

  const isRTL = false; // Currently supported languages are LTR

  const setLanguage = useCallback(async (lang: Language) => {
    console.log('Setting language to:', lang);
    setLanguageState(lang);
    try {
      await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
      console.log('Language saved successfully:', lang);
    } catch (error) {
      console.error('Failed to save language preference:', error);
    }
  }, []);

  const t = useCallback((key: string, vars?: Record<string, string | number>): string => {
    try {
      const keys = key.split('.');
      let value: any = translations[language];

      for (const k of keys) {
        if (value && typeof value === 'object') {
          value = value[k];
        } else {
          value = undefined;
          break;
        }
      }

      let out = typeof value === 'string' ? value : key;
      if (vars && out.includes('{{')) {
        for (const [vk, vv] of Object.entries(vars)) {
          out = out.split(`{{${vk}}}`).join(String(vv));
        }
      }
      return out;
    } catch (error) {
      console.error(`Translation error for key "${key}":`, error);
      return key;
    }
  }, [language]);

  useEffect(() => {
    const loadLanguage = async () => {
      try {
        const savedLanguage = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
        if (savedLanguage && ['en', 'am', 'ti', 'om', 'so'].includes(savedLanguage)) {
          setLanguageState(savedLanguage as Language);
        }
      } catch (error) {
        console.error('Failed to load language preference:', error);
      }
    };

    loadLanguage();
  }, []);

  const value: LanguageContextType = useMemo(() => ({
    language,
    setLanguage,
    t,
    isRTL,
  }), [language, setLanguage, t, isRTL]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};
