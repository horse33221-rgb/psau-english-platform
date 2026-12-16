import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft, Download, FileText, GraduationCap, Inbox, Link2, Lock, LogOut,
  Moon, Pin, Search, Send, Settings, Sun, Trash2, Unlock, X,
} from 'lucide-react';
import { fetchAllData, publicFileUrl, saveSettingsValue, supabase } from '@/lib/db';
import { applyAppearance } from '@/lib/theme';
import { AuthProvider, useAuth } from '@/lib/auth';
import type {
  AccessConfig, Appearance, Branding, Category, Course, FieldsConfig,
  Level, RequestStatus, Resource, SettingsValue, StudentRequest,
} from '@/lib/types';
import { AuthModal } from '@/components/AuthModal';
import { PinModal } from '@/components/PinModal';
import { RequestModal } from '@/components/RequestModal';
import { StudioModal, type StudioTab } from '@/components/StudioModal';
import { PreviewModal } from '@/components/PreviewModal';
import { ResourceFormModal } from '@/components/ResourceFormModal';

function Platform() {
  const { session, isAdmin, signOut } = useAuth();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [levels, setLevels] = useState<Level[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [requests, setRequests] = useState<StudentRequest[]>([]);
  const [branding, setBranding] = useState<Branding | null>(null);
  const [appearance, setAppearance] = useState<Appearance | null>(null);
  const [access, setAccess] = useState<AccessConfig | null>(null);
  const [fields, setFields] = useState<FieldsConfig | null>(null);
  const [adminPin, setAdminPin] = useState('1234');

  const [darkMode, setDarkMode] = useState(false);
  const [pinUnlocked, setPinUnlocked] = useState(false);
  const [currentLevelId, setCurrentLevelId] = useState<string | null>(null);
  const [currentCourseId, setCurrentCourseId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState<{ text: string; icon: string } | null>(null);

  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
