
import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  LayoutDashboard,
  Users,
  LogOut,
  Search,
  Plus,
  AlertCircle,
  CheckCircle,
  HelpCircle,
  MessageCircle,
  Trash2,
  Edit2,
  Eye,
  EyeOff,
  Menu,
  X,
  Settings,
  ChevronRight,
  UserCircle,
  BarChart3,
  ChevronLeft,
  Smartphone,
  CalendarDays,
  CreditCard,
  DollarSign,
  Timer,
  Camera,
  Lock,
  Check,
  Mail,
  Briefcase,
  Globe,
  Loader2,
  RefreshCw,
  Video,
  Music,
  Image as ImageIcon,
  Send,
  Bell,
  FileText,
  Download,
  PartyPopper,
  ShieldAlert
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { Client, ClientStatus, User, AppUser, Language, PaymentRecord } from './types';
import ClientForm from './components/ClientForm';
import AiModal from './components/AiModal';
import DeleteModal from './components/DeleteModal';
import PasswordModal from './components/PasswordModal';
import EditAppUserModal from './components/EditAppUserModal';
import { translations } from './translations';
import { supabase } from './services/supabaseClient';

// --- CONFIGURAÇÕES ---
const ADMIN_EMAIL = 'admin@tbiclientes.com.br';

// Função segura para gerar IDs únicos
const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
};

const AppLogo = ({ className = "w-24 h-24", showText = true, vertical = false, animate = true }: { className?: string, showText?: boolean, vertical?: boolean, animate?: boolean }) => (
  <div className={`flex items-center justify-center ${vertical ? 'flex-col gap-4' : 'gap-3'} select-none`}>
    <div className={`relative flex items-center justify-center ${className} ${animate ? 'animate-logo-glow' : ''}`}>
      <svg viewBox="0 0 200 200" className="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="logoGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#6366f1" />
          </linearGradient>
          <filter id="glow-filter">
            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <circle cx="100" cy="100" r="92" stroke="url(#logoGradient)" strokeWidth="4" className="opacity-40" />
        <circle cx="100" cy="100" r="82" stroke="white" strokeWidth="1" className="opacity-10" />
        <g transform="translate(-5, 0)" filter="url(#glow-filter)">
          <path d="M70 65 L115 100 L70 135" stroke="white" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M110 65 L155 100 L110 135" stroke="white" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" fill="none" className="opacity-60" />
        </g>
      </svg>
    </div>
    {showText && (
      <div className={`flex flex-col ${vertical ? 'items-center' : 'items-start'}`}>
        <span className={`font-black tracking-tighter bg-gradient-to-r from-brand-400 to-indigo-400 bg-clip-text text-transparent ${vertical ? 'text-4xl' : 'text-xl'}`}>Tbi Clientes</span>
        {!vertical && <span className="text-[10px] text-slate-500 uppercase font-bold tracking-[0.2em] leading-none">CRM EXCLUSIVE</span>}
        {vertical && <span className="text-sm text-slate-400 font-medium tracking-widest mt-1 opacity-60">GESTÃO INTELIGENTE</span>}
      </div>
    )}
  </div>
);

const formatSafeDate = (isoString: string, locale: string) => {
  if (!isoString) return "--/--/----";
  const datePart = isoString.split('T')[0];
  return new Date(datePart + 'T12:00:00').toLocaleDateString(locale);
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [clients, setClients] = useState<Client[]>([]);
  const [appUsers, setAppUsers] = useState<AppUser[]>([]);
  const [pendingRenewals, setPendingRenewals] = useState<string[]>([]);

  const [currentView, setCurrentView] = useState<'dashboard' | 'clients' | 'settings' | 'renewal' | 'support' | 'users'>('dashboard');
  const [dashboardTab, setDashboardTab] = useState<'home' | 'calendar' | 'summary'>('home');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string | null>(new Date().toLocaleDateString('en-CA'));
  const [aiClient, setAiClient] = useState<Client | null>(null);
  const [clientToDelete, setClientToDelete] = useState<Client | null>(null);
  const [appUserToDelete, setAppUserToDelete] = useState<AppUser | null>(null);
  const [appUserToEdit, setAppUserToEdit] = useState<AppUser | null>(null);
  const [isEditAppUserModalOpen, setIsEditAppUserModalOpen] = useState(false);

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);

  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [showRenewalSuccess, setShowRenewalSuccess] = useState(false);

  const [language, setLanguage] = useState<Language>('pt');
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [tempUserName, setTempUserName] = useState('');
  const profileInputRef = useRef<HTMLInputElement>(null);

  // Swipe State
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  const minSwipeDistance = 50;

  const t = translations[language];
  const dateLocale = language === 'pt' ? 'pt-BR' : language === 'en' ? 'en-US' : 'es-ES';

  // Lógica de Bloqueio por Expiração
  const isBlocked = useMemo(() => {
    if (!user || user.email === ADMIN_EMAIL || !user.trialEndsAt) return false;
    return new Date() > new Date(user.trialEndsAt);
  }, [user]);

  // Se bloqueado, força a aba de renovação
  useEffect(() => {
    if (isBlocked && currentView !== 'renewal') {
      setCurrentView('renewal');
    }
  }, [isBlocked, currentView]);

  // Carregar dados iniciais do Supabase
  useEffect(() => {
    if (user) {
      const fetchUserData = async () => {
        // Obter ID do usuário
        const { data: dbUser, error: dbUserError } = await supabase
          .from('app_users')
          .select('id')
          .eq('email', user.email)
          .single();

        if (dbUserError) {
          console.error("Erro ao buscar ID do usuário:", dbUserError);
          return;
        }

        // Carregar Clientes deste usuário
        const { data: dbClients, error: clientsError } = await supabase
          .from('clients')
          .select('*')
          .eq('app_user_id', dbUser.id)
          .order('created_at', { ascending: false });

        if (!clientsError) {
          setClients(dbClients.map(c => ({
            id: c.id,
            name: c.name,
            email: c.email || '',
            phone: c.phone || '',
            plan: c.plan,
            price: Number(c.price),
            appImage: c.app_image,
            status: c.status,
            expirationDate: c.expiration_date,
            notes: c.notes
          })));
        }

        // Se for admin, carregar todos os Revendedores
        if (user.email === ADMIN_EMAIL) {
          const { data: allUsers, error: usersError } = await supabase
            .from('app_users')
            .select('*')
            .order('created_at', { ascending: false });

          if (!usersError) {
            setAppUsers(allUsers.map(u => ({
              id: u.id,
              name: u.name,
              email: u.email,
              password: u.password,
              phone: u.phone || '',
              photo: u.photo || undefined,
              status: u.status,
              subscriptionEnd: u.subscription_end,
              paymentHistory: [] // Pode ser carregado sob demanda se necessário
            })));
          }
        }
      };

      fetchUserData();
    }
  }, [user?.email]);

  // Sincronizar usuário logado com as mudanças em appUsers
  useEffect(() => {
    if (user && user.email !== ADMIN_EMAIL) {
      // Real-time Supabase Subscription para o AppUser logado
      const channel = supabase
        .channel(`app_user_updates_${user.email}`)
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'app_users',
            filter: `email=eq.${user.email}`
          },
          (payload) => {
            const updated = payload.new as AppUser;
            console.log('Real-time update received for user:', updated);

            // Se a data de expiração mudou, mostrar alerta de sucesso
            if (updated.subscriptionEnd !== user.trialEndsAt) {
              setPaymentMessage({ type: 'success', text: 'O plano mensal foi renovado com sucesso!' });
              setShowRenewalSuccess(true);

              // Ocultar alerta após 5 segundos
              setTimeout(() => {
                setShowRenewalSuccess(false);
                setPaymentMessage(null);
              }, 5000);
            }

            setUser((prev: User | null) => {
              if (!prev) return null;
              return {
                ...prev,
                name: updated.name,
                photo: updated.photo,
                subscription: updated.status === 'active' ? 'pro' : 'trial',
                trialEndsAt: updated.subscriptionEnd,
                paymentHistory: updated.paymentHistory || []
              };
            });
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [user?.email]);

  // Handlers para o Deslizar (Swipe)
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd || isBlocked) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe) {
      if (dashboardTab === 'home') setDashboardTab('calendar');
      else if (dashboardTab === 'calendar') setDashboardTab('summary');
    }
    if (isRightSwipe) {
      if (dashboardTab === 'summary') setDashboardTab('calendar');
      else if (dashboardTab === 'calendar') setDashboardTab('home');
    }
  };

  const getTrialDaysLeft = () => {
    if (!user || !user.trialEndsAt) return 0;
    const end = new Date(user.trialEndsAt).getTime();
    const now = new Date().getTime();
    const diff = Math.ceil((end - now) / (1000 * 3600 * 24));
    return diff > 0 ? diff : 0;
  };

  const handleRequestRenewal = async () => {
    if (!user) return;

    setIsProcessingPayment(true);
    setPaymentMessage({ type: 'success', text: t.renewal.processingMsg });

    try {
      // Obter o ID do usuário no Supabase
      const { data: dbUser, error: dbError } = await supabase
        .from('app_users')
        .select('id')
        .eq('email', user.email)
        .single();

      if (dbError) throw dbError;

      // Chamar Edge Function de Checkout
      const { data, error } = await supabase.functions.invoke('mercadopago-checkout', {
        body: {
          userId: dbUser.id,
          userEmail: user.email,
          userName: user.name
        }
      });

      if (error) throw error;

      // Redirecionar para o link do Mercado Pago
      if (data?.checkout_url) {
        window.location.href = data.checkout_url;
      } else {
        throw new Error("Link de checkout não gerado.");
      }

    } catch (err) {
      console.error('Erro na renovação:', err);
      setIsProcessingPayment(false);
      setPaymentMessage({ type: 'error', text: 'Erro ao iniciar pagamento. Tente novamente.' });
    }
  };

  const handleDownloadReceipt = (record: PaymentRecord) => {
    if (!user) return;

    const doc = new jsPDF();
    const dateStr = new Date(record.date).toLocaleDateString(dateLocale, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const amountStr = record.amount.toLocaleString(dateLocale, { style: 'currency', currency: 'BRL' });

    // Design do Recibo
    doc.setFillColor(240, 249, 255); // Fundo azul claro
    doc.rect(0, 0, 210, 60, 'F');

    doc.setFont("helvetica", "bold");
    doc.setFontSize(24);
    doc.setTextColor(2, 132, 199); // Azul brand
    doc.text("TBI CLIENTES", 105, 25, { align: 'center' });

    doc.setFontSize(14);
    doc.setTextColor(71, 85, 105);
    doc.text("GESTÃO INTELIGENTE", 105, 35, { align: 'center' });

    doc.setDrawColor(203, 213, 225);
    doc.line(20, 60, 190, 60);

    doc.setFontSize(18);
    doc.setTextColor(30, 41, 59);
    doc.text("RECIBO DE PAGAMENTO", 105, 80, { align: 'center' });

    // Informações do Pagamento
    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139);

    doc.text("Identificador do Recibo:", 30, 100);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 41, 59);
    doc.text(`#${record.id.toUpperCase()}`, 180, 100, { align: 'right' });

    doc.setDrawColor(241, 245, 249);
    doc.line(30, 105, 180, 105);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139);
    doc.text("Data e Hora:", 30, 115);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 41, 59);
    doc.text(dateStr, 180, 115, { align: 'right' });

    doc.line(30, 120, 180, 120);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139);
    doc.text("Cliente:", 30, 130);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 41, 59);
    doc.text(`${user.name} (${user.email})`, 180, 130, { align: 'right' });

    doc.line(30, 135, 180, 135);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139);
    doc.text("Descrição do Serviço:", 30, 145);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 41, 59);
    doc.text(record.label, 180, 145, { align: 'right' });

    doc.line(30, 150, 180, 150);

    // Valor Total
    doc.setFillColor(248, 250, 252);
    doc.rect(30, 165, 150, 20, 'F');
    doc.setFontSize(14);
    doc.text("VALOR TOTAL", 40, 178);
    doc.setFontSize(16);
    doc.text(amountStr, 170, 178, { align: 'right' });

    // Status
    doc.setTextColor(22, 163, 74);
    doc.setFontSize(12);
    doc.text("STATUS: PAGAMENTO CONFIRMADO", 105, 200, { align: 'center' });

    // Rodapé
    doc.setFontSize(10);
    doc.setTextColor(148, 163, 184);
    doc.text("Este é um documento digital gerado automaticamente pela plataforma TBI Clientes.", 105, 270, { align: 'center' });
    doc.text("tbiclientes.com.br", 105, 275, { align: 'center' });

    doc.save(`recibo-tbi-${record.id}.pdf`);
  };

  const confirmRenewal = async (email: string) => {
    const { data: u, error: fetchError } = await supabase
      .from('app_users')
      .select('*')
      .eq('email', email)
      .single();

    if (fetchError || !u) return;

    const currentEnd = new Date(u.subscription_end);
    const now = new Date();
    const startDate = currentEnd < now ? now : currentEnd;
    startDate.setDate(startDate.getDate() + 30);
    const newEnd = startDate.toISOString();

    // 1. Atualizar Usuário no Supabase
    const { error: updateError } = await supabase
      .from('app_users')
      .update({
        subscription_end: newEnd,
        status: 'active'
      })
      .eq('email', email);

    if (updateError) return;

    // 2. Registrar Pagamento no Supabase
    await supabase.from('payment_records').insert({
      app_user_id: u.id,
      date: new Date().toISOString(),
      label: 'Renovação Mensal - Plano Pro (Manual)',
      amount: 26.90,
      status: 'paid'
    });

    // 3. Atualizar Estado Local
    setAppUsers(prev => prev.map(old => old.email === email ? {
      ...old,
      subscriptionEnd: newEnd,
      status: 'active' as const
    } : old));

    setPendingRenewals((prev: string[]) => prev.filter((e: string) => e !== email));

    const msg = t.dashboard.adminConfirmMsgWa.replace('{date}', new Date().toLocaleDateString(dateLocale));
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const handleMessageAppUser = (appUser: AppUser) => {
    const adapted: Client = {
      id: appUser.id,
      name: appUser.name,
      email: appUser.email,
      phone: appUser.phone || '',
      plan: 'Plano Revenda',
      price: 26.90,
      status: appUser.status as any,
      expirationDate: appUser.subscriptionEnd
    };
    setAiClient(adapted);
  };

  const [emailSending, setEmailSending] = useState<string | null>(null);
  const [emailSuccess, setEmailSuccess] = useState<string | null>(null);

  const sendEmailNotification = async (appUser: AppUser) => {
    setEmailSending(appUser.id);
    setEmailSuccess(null);
    try {
      const today = new Date();
      const expDate = new Date(appUser.subscriptionEnd);
      const daysLeft = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      const type = daysLeft > 0 ? 'expiring_soon' : 'expired';

      const res = await supabase.functions.invoke('send-email', {
        body: {
          to: appUser.email,
          clientName: appUser.name,
          daysLeft: Math.max(0, daysLeft),
          type
        }
      });

      if (res.error) throw new Error(res.error.message);
      setEmailSuccess(appUser.id);
      setTimeout(() => setEmailSuccess(null), 3000);
    } catch (err: any) {
      alert('Erro ao enviar e-mail: ' + err.message);
    } finally {
      setEmailSending(null);
    }
  };


  const handleLogout = () => {
    setUser(null);
    setClients([]);
    setAiClient(null);
    setEditingClient(null);
    setCurrentView('dashboard');
    setDashboardTab('home');
    setLoginEmail('');
    setLoginPassword('');
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (isRegistering) {
      if (!loginEmail || !loginPassword || !confirmPassword) {
        setLoginError(t.login.errorFill);
        return;
      }
      if (loginPassword !== confirmPassword) {
        setLoginError(t.login.errorMatch);
        return;
      }

      const trialEnd = new Date();
      trialEnd.setDate(trialEnd.getDate() + 3);

      const registerUser = async () => {
        const { data, error } = await supabase
          .from('app_users')
          .insert({
            name: loginEmail.split('@')[0],
            email: loginEmail,
            password: loginPassword,
            status: 'trial',
            subscription_end: trialEnd.toISOString()
          })
          .select()
          .single();

        if (error) {
          if (error.code === '23505') setLoginError("Este email já está cadastrado.");
          else setLoginError("Erro ao registrar: " + error.message);
          return;
        }

        setUser({
          name: data.name,
          email: data.email,
          subscription: 'trial',
          maxClients: 20,
          trialEndsAt: data.subscription_end,
          paymentHistory: []
        });
        setClients([]);
        setIsRegistering(false);
      };

      registerUser();
      return;
    }

    const performLogin = async () => {
      // Login Admin Hardcoded ou via DB
      if (loginEmail === ADMIN_EMAIL && loginPassword === '#Senhasecreta2e') {
        setUser({
          name: 'Administrador',
          email: loginEmail,
          subscription: 'pro',
          maxClients: Infinity,
        });
        return;
      }

      // Login Usuário comum no Supabase
      const { data: found, error } = await supabase
        .from('app_users')
        .select('*')
        .eq('email', loginEmail)
        .eq('password', loginPassword)
        .single();

      if (error || !found) {
        setLoginError(t.login.errorInvalid);
      } else {
        setUser({
          name: found.name,
          email: found.email,
          subscription: found.status === 'active' ? 'pro' : 'trial',
          maxClients: found.status === 'active' ? Infinity : 20,
          trialEndsAt: found.subscription_end,
          paymentHistory: [],
          photo: found.photo || undefined
        });
      }
    };

    performLogin();
  };

  const stats = useMemo(() => {
    const active = clients.filter(c => c.status === 'active').length;
    const expired = clients.filter(c => c.status === 'expired').length;
    const trial = clients.filter(c => c.status === 'trial').length;
    const revenue = clients.filter(c => c.status === 'active').reduce((sum, c) => sum + (c.price || 0), 0);
    const totalPotential = clients.reduce((sum, c) => sum + (c.price || 0), 0);
    const percentage = totalPotential > 0 ? (revenue / totalPotential) * 100 : 0;
    return { total: clients.length, active, expired, trial, revenue, percentage };
  }, [clients]);

  const dashboardStats = useMemo(() => {
    const now = new Date();
    const todayStr = now.toLocaleDateString('en-CA');
    const tomorrow = new Date(now); tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toLocaleDateString('en-CA');

    let overdue = 0, dueToday = 0, dueTomorrow = 0;
    clients.forEach(c => {
      const dStr = c.expirationDate.split('T')[0];
      if (c.status === 'expired') overdue++;
      else if (dStr === todayStr) dueToday++;
      else if (dStr === tomorrowStr) dueTomorrow++;
    });
    return { overdue, dueToday, dueTomorrow };
  }, [clients]);

  const calendarGrid = useMemo(() => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const grid = [];
    for (let i = 0; i < firstDay; i++) grid.push(null);
    for (let i = 1; i <= daysInMonth; i++) grid.push(i);
    return grid;
  }, [calendarDate]);

  const clientsOnSelectedDate = useMemo(() => {
    if (!selectedCalendarDate) return [];
    return clients.filter(c => c.expirationDate.split('T')[0] === selectedCalendarDate);
  }, [clients, selectedCalendarDate]);

  const SidebarContent = () => (
    <>
      <div className="p-6 flex flex-col items-center"><AppLogo showText vertical className="w-20 h-20" animate={false} /></div>
      <nav className="flex-1 px-4 space-y-2">
        {!isBlocked && (
          <>
            <button onClick={() => { setCurrentView('dashboard'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${currentView === 'dashboard' ? 'bg-brand-500/10 text-brand-400' : 'text-slate-400 hover:text-white'}`}><LayoutDashboard size={20} />Dashboard</button>
            {user?.email !== ADMIN_EMAIL && <button onClick={() => { setCurrentView('clients'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${currentView === 'clients' ? 'bg-brand-500/10 text-brand-400' : 'text-slate-400 hover:text-white'}`}><Users size={20} />Clientes</button>}
          </>
        )}
        <button onClick={() => { setCurrentView('renewal'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${currentView === 'renewal' ? 'bg-brand-500/10 text-brand-400' : 'text-slate-400 hover:text-white'}`}><CreditCard size={20} />Renovação</button>
        {!isBlocked && (
          <>
            <button onClick={() => { setCurrentView('support'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${currentView === 'support' ? 'bg-brand-500/10 text-brand-400' : 'text-slate-400 hover:text-white'}`}><HelpCircle size={20} />Suporte</button>
            {user?.email === ADMIN_EMAIL && <button onClick={() => { setCurrentView('users'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${currentView === 'users' ? 'bg-brand-500/10 text-brand-400' : 'text-slate-400 hover:text-white'}`}><Briefcase size={20} />Revendas</button>}
            <button onClick={() => { setCurrentView('settings'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${currentView === 'settings' ? 'bg-brand-500/10 text-brand-400' : 'text-slate-400 hover:text-white'}`}><Settings size={20} />Configurações</button>
          </>
        )}
      </nav>
      <div className="p-4 border-t border-slate-800">
        <div className="flex items-center gap-3 mb-6 px-2 bg-slate-900/40 p-3 rounded-2xl border border-white/5">
          <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center border border-brand-500/30 overflow-hidden shrink-0 shadow-lg shadow-brand-500/10">
            {user?.photo ? (
              <img src={user.photo} className="w-full h-full object-cover" alt="Profile" />
            ) : (
              <span className="font-bold text-brand-400">{user?.name?.charAt(0).toUpperCase()}</span>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-white truncate">{user?.name}</p>
            <p className="text-[10px] text-slate-500 truncate font-medium">{user?.email}</p>
          </div>
        </div>
        <button onClick={handleLogout} className="w-full p-4 flex items-center gap-3 text-red-400 hover:bg-red-500/10 rounded-2xl transition-all font-black uppercase tracking-widest text-[10px] border border-red-500/10 group"><LogOut size={18} className="group-hover:scale-110 transition-transform" /> {translations[language].sidebar.logout}</button>
      </div>
    </>
  );

  if (!user) return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md animate-fade-in">
        <div className="flex flex-col items-center mb-12">
          <AppLogo vertical className="w-44 h-44 mb-4" />
        </div>

        <div className="bg-slate-900/40 backdrop-blur-xl rounded-[2.5rem] shadow-2xl border border-white/10 p-10 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-brand-500 via-indigo-500 to-brand-500 opacity-50"></div>

          <h2 className="text-2xl font-bold text-center mb-8 text-white tracking-tight">
            {isRegistering ? t.login.registerBtn : t.login.loginBtn}
          </h2>

          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1 tracking-wider">{t.login.email}</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                <input
                  type="email"
                  placeholder="seu@email.com"
                  value={loginEmail}
                  onChange={e => setLoginEmail(e.target.value)}
                  className="w-full bg-slate-950/50 border border-slate-800 rounded-2xl pl-12 pr-4 py-4 text-white outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 transition-all placeholder:text-slate-600 font-medium"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1 tracking-wider">{t.login.password}</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={loginPassword}
                  onChange={e => setLoginPassword(e.target.value)}
                  className="w-full bg-slate-950/50 border border-slate-800 rounded-2xl pl-12 pr-12 py-4 text-white outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 transition-all placeholder:text-slate-600 font-medium"
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors">
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            {isRegistering && (
              <div className="space-y-1.5 animate-fade-in">
                <label className="text-xs font-bold text-slate-500 uppercase ml-1 tracking-wider">{t.login.confirmPassword}</label>
                <div className="relative">
                  <CheckCircle className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    className="w-full bg-slate-950/50 border border-slate-800 rounded-2xl pl-12 pr-4 py-4 text-white outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 transition-all placeholder:text-slate-600 font-medium"
                  />
                </div>
              </div>
            )}

            {loginError && (
              <div className="text-red-400 text-sm text-center bg-red-500/10 border border-red-500/20 py-3 rounded-2xl font-medium">
                {loginError}
              </div>
            )}

            <button type="submit" className="w-full bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white font-bold py-4 rounded-2xl shadow-xl shadow-brand-500/20 transition-all active:scale-[0.98] mt-4 uppercase tracking-widest text-sm">
              {isRegistering ? t.login.registerBtn : t.login.loginBtn}
            </button>
          </form>

          <button onClick={() => { setIsRegistering(!isRegistering); setLoginError(''); }} className="w-full mt-8 text-slate-400 text-xs font-bold uppercase tracking-widest hover:text-brand-400 transition-colors">
            {isRegistering ? t.login.toggleLogin : t.login.toggleRegister}
          </button>
        </div>

        <p className="text-center mt-8 text-slate-600 text-[10px] uppercase font-bold tracking-[0.3em]">
          © 2025 Tbi Clientes Ecosystem
        </p>
      </div>
    </div>
  );

  const daysUntilExp = getTrialDaysLeft();
  const isTooEarlyToRenew = daysUntilExp > 5;

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100">

      <aside className="hidden md:flex w-72 flex-col bg-slate-900/50 border-r border-slate-800 shrink-0 backdrop-blur-md sticky top-0 h-screen overflow-y-auto">
        <SidebarContent />
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        {!isBlocked && user.subscription === 'trial' && (
          <div className="bg-gradient-to-r from-brand-600 to-indigo-600 text-white px-6 py-2.5 text-xs font-black uppercase tracking-widest text-center flex justify-between items-center shadow-lg relative z-20">
            <span>{translations[language].trialBanner.daysLeft.replace('{days}', (daysUntilExp || 0).toString())}</span>
            <button onClick={() => setCurrentView('renewal')} className="bg-white/20 px-3 py-1 rounded-full text-[10px] font-black border border-white/30 hover:bg-white/30 transition-all">{translations[language].trialBanner.renew}</button>
          </div>
        )}

        {isBlocked && (
          <div className="bg-red-600 text-white px-6 py-3 text-xs font-black uppercase tracking-widest text-center flex justify-center items-center gap-2 shadow-lg relative z-20 animate-pulse-slow">
            <ShieldAlert size={16} />
            <span>PAINEL BLOQUEADO - REGULARIZE SUA ASSINATURA PARA VOLTAR A USAR O SISTEMA</span>
          </div>
        )}

        <header className="md:hidden flex items-center justify-between p-4 bg-slate-900 border-b border-slate-800 shrink-0 sticky top-0 z-30">
          <AppLogo className="w-10 h-10" showText={false} />
          <button onClick={() => setIsMobileMenuOpen(true)} className="text-slate-400 p-2 bg-slate-800 rounded-xl"><Menu size={24} /></button>
        </header>

        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex">
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setIsMobileMenuOpen(false)}></div>
            <div className="relative w-72 bg-slate-900 h-full flex flex-col border-r border-slate-800 shadow-2xl">
              <SidebarContent />
            </div>
          </div>
        )}

        <main className="flex-1 p-4 md:p-8 bg-slate-950 relative">
          {currentView === 'dashboard' && !isBlocked && (
            <div
              className="w-full max-w-4xl mx-auto space-y-6 md:space-y-8"
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
            >
              {/* Notificações Admin */}
              {user.email === ADMIN_EMAIL && pendingRenewals.length > 0 && (
                <div className="bg-brand-900/20 border border-brand-500/30 rounded-[2rem] p-6 animate-pulse-slow">
                  <h3 className="text-xs font-black uppercase tracking-widest text-brand-400 mb-4 flex items-center gap-2">
                    <Bell size={16} /> {t.dashboard.adminNotifications}
                  </h3>
                  <div className="space-y-3">
                    {pendingRenewals.map(email => (
                      <div key={email} className="bg-slate-900/60 p-4 rounded-2xl flex justify-between items-center border border-white/5">
                        <p className="text-sm font-medium text-slate-300">{t.dashboard.pendingRenewalMsg.replace('{email}', email)}</p>
                        <button onClick={() => confirmRenewal(email)} className="bg-brand-600 hover:bg-brand-500 text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all">
                          {t.dashboard.confirmRenewal}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex border-b border-slate-800 mb-6 sticky top-0 md:top-0 bg-slate-950/95 backdrop-blur-md z-20 pt-2">
                <button onClick={() => setDashboardTab('home')} className={`flex-1 pb-3 text-xs uppercase tracking-widest font-black border-b-2 transition-colors ${dashboardTab === 'home' ? 'border-brand-500 text-brand-400' : 'border-transparent text-slate-500'}`}>{t.dashboard.tabs.home}</button>
                <button onClick={() => setDashboardTab('calendar')} className={`flex-1 pb-3 text-xs uppercase tracking-widest font-black border-b-2 transition-colors ${dashboardTab === 'calendar' ? 'border-brand-500 text-brand-400' : 'border-transparent text-slate-500'}`}>{t.dashboard.tabs.calendar}</button>
                <button onClick={() => setDashboardTab('summary')} className={`flex-1 pb-3 text-xs uppercase tracking-widest font-black border-b-2 transition-colors ${dashboardTab === 'summary' ? 'border-brand-500 text-brand-400' : 'border-transparent text-slate-500'}`}>{t.dashboard.tabs.summary}</button>
              </div>

              {dashboardTab === 'home' && (
                <div className="space-y-8 animate-fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <button
                      onClick={() => { setCurrentView('clients'); setFilterStatus(ClientStatus.Expired); }}
                      className="bg-slate-900/40 p-5 rounded-3xl border border-slate-800 text-center cursor-pointer hover:border-red-500 transition-all hover:bg-slate-900/60 active:scale-95 group"
                    >
                      <p className="text-3xl font-black text-red-500 mb-1 group-hover:scale-110 transition-transform">{dashboardStats.overdue}</p>
                      <p className="text-[10px] uppercase font-bold text-slate-500 tracking-tighter">{t.dashboard.overdue}</p>
                    </button>
                    <button
                      onClick={() => {
                        setDashboardTab('calendar');
                        const d = new Date().toLocaleDateString('en-CA');
                        setSelectedCalendarDate(d);
                        setCalendarDate(new Date());
                      }}
                      className="bg-slate-900/40 p-5 rounded-3xl border border-slate-800 text-center cursor-pointer hover:border-brand-400 transition-all hover:bg-slate-900/60 active:scale-95 group"
                    >
                      <p className="text-3xl font-black text-brand-400 mb-1 group-hover:scale-110 transition-transform">{dashboardStats.dueToday}</p>
                      <p className="text-[10px] uppercase font-bold text-slate-500 tracking-tighter">{t.dashboard.today}</p>
                    </button>
                    <button
                      onClick={() => {
                        setDashboardTab('calendar');
                        const tomorrow = new Date();
                        tomorrow.setDate(tomorrow.getDate() + 1);
                        const d = tomorrow.toLocaleDateString('en-CA');
                        setSelectedCalendarDate(d);
                        setCalendarDate(tomorrow);
                      }}
                      className="bg-slate-900/40 p-5 rounded-3xl border border-slate-800 text-center cursor-pointer hover:border-yellow-500 transition-all hover:bg-slate-900/60 active:scale-95 group"
                    >
                      <p className="text-3xl font-black text-yellow-500 mb-1 group-hover:scale-110 transition-transform">{dashboardStats.dueTomorrow}</p>
                      <p className="text-[10px] uppercase font-bold text-slate-500 tracking-tighter">{t.dashboard.tomorrow}</p>
                    </button>
                  </div>
                  <div className="space-y-5">
                    <div className="flex justify-between items-center">
                      <h3 className="text-sm font-black uppercase tracking-widest text-slate-400">{t.dashboard.tomorrow}</h3>
                      <button onClick={() => { setEditingClient(null); setIsFormOpen(true); }} className="text-brand-400 text-xs font-bold flex items-center gap-1.5 hover:underline bg-brand-500/10 px-3 py-1.5 rounded-full"><Plus size={14} /> {t.dashboard.newCharge}</button>
                    </div>
                    {clients.filter(c => c.expirationDate.split('T')[0] === new Date(Date.now() + 86400000).toLocaleDateString('en-CA')).length === 0 ? (
                      <div className="bg-slate-900/20 p-12 rounded-[2rem] border border-dashed border-slate-800 text-center text-slate-500 font-medium">Nenhum vencimento para amanhã.</div>
                    ) : (
                      <div className="grid gap-4">
                        {clients.filter(c => c.expirationDate.split('T')[0] === new Date(Date.now() + 86400000).toLocaleDateString('en-CA')).map(c => (
                          <div key={c.id} className="bg-slate-900/40 p-4 rounded-3xl border border-slate-800 flex justify-between items-center hover:border-brand-500/30 transition-all hover:bg-slate-900/60 group">
                            <div className="flex items-center gap-4">
                              {c.appImage ? <img src={c.appImage} className="w-12 h-12 rounded-2xl object-cover shadow-lg" /> : <div className="w-12 h-12 rounded-2xl bg-slate-800 flex items-center justify-center font-black text-lg text-slate-400">{user?.name?.charAt(0)}</div>}
                              <div>
                                <p className="font-bold text-white group-hover:text-brand-400 transition-colors">{c.name}</p>
                                <p className="text-xs text-slate-500 font-medium">{c.plan}</p>
                              </div>
                            </div>
                            <button onClick={() => setAiClient(c)} className="p-4 bg-green-600/10 text-green-400 rounded-2xl hover:bg-green-600/20 transition-all active:scale-95"><MessageCircle size={20} /></button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {dashboardTab === 'calendar' && (
                <div className="space-y-6 animate-fade-in">
                  <div className="bg-slate-900/40 p-8 rounded-[2.5rem] border border-slate-800 shadow-xl">
                    <div className="flex justify-between items-center mb-8">
                      <h4 className="text-[10px] uppercase font-black tracking-[0.2em] text-slate-500">Fluxo Mensal</h4>
                      <button onClick={() => { setEditingClient(null); setIsFormOpen(true); }} className="bg-brand-600 text-white px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:bg-brand-500 transition-all shadow-lg shadow-brand-500/20">
                        <Plus size={14} /> {t.dashboard.newCharge}
                      </button>
                    </div>

                    <div className="flex justify-between items-center mb-10">
                      <button onClick={() => setCalendarDate(new Date(calendarDate.getFullYear(), calendarDate.getMonth() - 1, 1))} className="p-3 hover:bg-slate-800 rounded-2xl transition-all text-slate-400"><ChevronLeft size={24} /></button>
                      <h3 className="font-black uppercase tracking-widest text-xl text-white">{calendarDate.toLocaleDateString(dateLocale, { month: 'long', year: 'numeric' })}</h3>
                      <button onClick={() => setCalendarDate(new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 1))} className="p-3 hover:bg-slate-800 rounded-2xl transition-all text-slate-400"><ChevronRight size={24} /></button>
                    </div>

                    <div className="grid grid-cols-7 gap-3 text-center mb-6">
                      {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(d => (
                        <div key={d} className="text-[10px] uppercase font-black text-slate-600 tracking-tighter">{d}</div>
                      ))}
                    </div>

                    <div className="grid grid-cols-7 gap-3">
                      {calendarGrid.map((day, idx) => {
                        if (day === null) return <div key={`empty-${idx}`} />;

                        const dStr = `${calendarDate.getFullYear()}-${String(calendarDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                        const isSelected = selectedCalendarDate === dStr;
                        const hasExpirations = clients.some(c => c.expirationDate.split('T')[0] === dStr);
                        const isToday = new Date().toLocaleDateString('en-CA') === dStr;

                        return (
                          <button
                            key={day}
                            onClick={() => setSelectedCalendarDate(dStr)}
                            className={`aspect-square rounded-2xl flex flex-col items-center justify-center relative transition-all border-2 ${isSelected
                              ? 'bg-brand-600 border-brand-400 text-white shadow-xl shadow-brand-500/30 scale-110 z-10'
                              : isToday
                                ? 'bg-slate-800 border-brand-500/50 text-brand-400'
                                : 'bg-slate-950/50 border-slate-800/50 text-slate-500 hover:border-slate-700 hover:text-slate-300'
                              }`}
                          >
                            <span className="text-sm font-black">{day}</span>
                            {hasExpirations && !isSelected && (
                              <div className="absolute bottom-2 w-1.5 h-1.5 rounded-full bg-brand-500 shadow-[0_0_8px_rgba(14,165,233,0.8)]"></div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-5">
                    {selectedCalendarDate ? (
                      <>
                        <div className="flex justify-between items-center px-2">
                          <h4 className="text-[10px] uppercase font-black text-slate-400 tracking-[0.2em]">
                            {new Date(selectedCalendarDate + 'T12:00:00').toLocaleDateString(dateLocale, { day: 'numeric', month: 'long' })}
                          </h4>
                          <span className="text-[10px] bg-slate-800 px-3 py-1 rounded-full text-slate-400 font-black uppercase tracking-tighter border border-slate-700">
                            {clientsOnSelectedDate.length} {clientsOnSelectedDate.length === 1 ? 'cliente' : 'clientes'}
                          </span>
                        </div>

                        {clientsOnSelectedDate.length > 0 ? (
                          <div className="grid gap-4">
                            {clientsOnSelectedDate.map(c => (
                              <div key={c.id} className="bg-slate-900/40 p-4 rounded-3xl border border-slate-800 flex justify-between items-center hover:border-brand-500/30 transition-all group">
                                <div className="flex items-center gap-4">
                                  {c.appImage ? <img src={c.appImage} className="w-12 h-12 rounded-2xl object-cover shadow-md" /> : <div className="w-12 h-12 rounded-2xl bg-slate-800 flex items-center justify-center font-black text-slate-500">{user?.name?.charAt(0)}</div>}
                                  <div>
                                    <p className="font-bold text-white group-hover:text-brand-400 transition-colors">{c.name}</p>
                                    <p className="text-xs text-slate-500 font-medium tracking-tight">{c.plan} • {c.price.toLocaleString(dateLocale, { style: 'currency', currency: 'BRL' })}</p>
                                  </div>
                                </div>
                                <button onClick={() => setAiClient(c)} className="p-4 bg-green-600/10 text-green-400 rounded-2xl hover:bg-green-600/20 transition-all active:scale-95">
                                  <MessageCircle size={20} />
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="bg-slate-900/20 p-16 rounded-[2.5rem] border border-dashed border-slate-800 text-center text-slate-600 font-medium animate-fade-in">
                            <AlertCircle size={48} className="mx-auto mb-4 opacity-10" />
                            <p className="text-sm">Nenhum cliente vence neste dia.</p>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="bg-slate-900/20 p-16 rounded-[2.5rem] border border-dashed border-slate-800 text-center text-slate-600 font-medium animate-fade-in">
                        <CalendarDays size={48} className="mx-auto mb-4 opacity-10" />
                        <p className="text-sm uppercase tracking-widest text-xs font-black">{t.dashboard.touchDetails}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {dashboardTab === 'summary' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-5 animate-fade-in">
                  <div className="bg-slate-900/40 p-8 rounded-[2rem] border border-slate-800 shadow-xl">
                    <p className="text-[10px] uppercase font-black text-slate-500 tracking-[0.2em] mb-3">{t.dashboard.summaryTitle.total}</p>
                    <p className="text-4xl font-black text-white">{stats.total}</p>
                  </div>
                  <div className="bg-slate-900/40 p-8 rounded-[2rem] border border-slate-800 shadow-xl">
                    <p className="text-[10px] uppercase font-black text-green-500 tracking-[0.2em] mb-3">{t.dashboard.summaryTitle.active}</p>
                    <p className="text-4xl font-black text-green-400">{stats.active}</p>
                  </div>
                  <div className="bg-slate-900/40 p-8 rounded-[2rem] border border-slate-800 shadow-xl sm:col-span-1 lg:col-span-2">
                    <p className="text-[10px] uppercase font-black text-brand-400 tracking-[0.2em] mb-4">{t.dashboard.summaryTitle.revenue}</p>
                    <div className="flex items-end justify-between mb-6">
                      <p className="text-5xl font-black text-white">{stats.revenue.toLocaleString(dateLocale, { style: 'currency', currency: 'BRL' })}</p>
                      <span className="text-xs text-slate-500 font-bold bg-slate-800 px-4 py-1.5 rounded-full border border-slate-700">{Math.round(stats.percentage)}% faturado</span>
                    </div>
                    <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden p-0.5 border border-slate-800">
                      <div className="h-full bg-gradient-to-r from-brand-600 to-indigo-600 rounded-full transition-all duration-1000 shadow-[0_0_15px_rgba(14,165,233,0.4)]" style={{ width: `${stats.percentage}%` }}></div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {currentView === 'clients' && !isBlocked && (
            <div className="w-full max-w-5xl mx-auto space-y-8 animate-fade-in">
              <div className="flex justify-between items-center">
                <h2 className="text-3xl font-black text-white tracking-tighter uppercase">{t.clients.title}</h2>
                <button onClick={() => { setEditingClient(null); setIsFormOpen(true); }} className="bg-brand-600 hover:bg-brand-500 text-white px-6 py-3 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center gap-2 shadow-xl shadow-brand-600/20 active:scale-95 transition-all"><Plus size={18} /> {t.clients.newClient}</button>
              </div>

              <div className="flex gap-2 overflow-x-auto pb-4 no-scrollbar">
                {(['all', ClientStatus.Active, ClientStatus.Expired, ClientStatus.Trial] as const).map(status => (
                  <button key={status} onClick={() => setFilterStatus(status)} className={`px-6 py-2.5 rounded-full text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-all border-2 ${filterStatus === status ? 'bg-brand-600 border-brand-500 text-white shadow-lg shadow-brand-500/20' : 'bg-slate-900/40 border-slate-800 text-slate-500 hover:border-slate-700 hover:text-slate-300'}`}>{status === 'all' ? t.clients.filters.all : t.clients.filters[status as keyof typeof t.clients.filters]}</button>
                ))}
              </div>

              <div className="relative group">
                <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-brand-400 transition-colors" size={20} />
                <input type="text" placeholder={t.clients.searchPlaceholder} value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full bg-slate-900/40 border border-slate-800 rounded-[1.5rem] pl-14 pr-6 py-4 outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 transition-all placeholder:text-slate-600 font-medium" />
              </div>

              <div className="grid gap-4">
                {clients.filter(c => {
                  const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase());
                  const matchesStatus = filterStatus === 'all' || c.status === filterStatus;
                  return matchesSearch && matchesStatus;
                }).map(c => (
                  <div key={c.id} className="bg-slate-900/40 p-5 rounded-[2rem] border border-slate-800 flex flex-col sm:flex-row justify-between items-center group hover:border-brand-500/30 transition-all hover:bg-slate-900/60 gap-4">
                    <div className="flex items-center gap-5 w-full">
                      {c.appImage ? <img src={c.appImage} className="w-16 h-16 rounded-[1.2rem] object-cover shadow-xl" /> : <div className="w-16 h-16 rounded-[1.2rem] bg-slate-800 flex items-center justify-center font-black text-2xl text-slate-500">{user?.name?.charAt(0)}</div>}
                      <div className="flex-1">
                        <p className="font-black text-white text-lg tracking-tight group-hover:text-brand-400 transition-colors">{c.name}</p>
                        <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">{c.plan} • <span className={c.status === 'expired' ? 'text-red-500' : 'text-slate-400'}>{formatSafeDate(c.expirationDate, dateLocale)}</span></p>
                      </div>
                    </div>
                    <div className="flex gap-2 w-full sm:w-auto">
                      <button onClick={() => setAiClient(c)} className="flex-1 sm:flex-none px-4 py-2 bg-green-600/10 text-green-400 rounded-xl hover:bg-green-600/20 transition-all flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wide border border-green-600/10">
                        <MessageCircle size={18} />
                        <span>{t.clients.card.msgBtn}</span>
                      </button>
                      {c.email && (
                        <button
                          onClick={() => sendEmailNotification({ id: c.id, name: c.name, email: c.email, phone: c.phone || '', subscriptionEnd: c.expirationDate, status: c.status as any, photo: undefined })}
                          disabled={emailSending === c.id}
                          title="Enviar notificação por e-mail"
                          className={`flex-1 sm:flex-none px-4 py-2 rounded-xl transition-all flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wide border ${emailSuccess === c.id ? 'bg-emerald-600/20 text-emerald-400 border-emerald-500/30' : 'bg-blue-600/10 text-blue-400 border-blue-600/10 hover:bg-blue-600/20'} disabled:opacity-50`}
                        >
                          {emailSending === c.id ? <Loader2 size={18} className="animate-spin" /> : emailSuccess === c.id ? <Check size={18} /> : <Mail size={18} />}
                          <span>{emailSuccess === c.id ? 'Enviado!' : 'Email'}</span>
                        </button>
                      )}
                      <button onClick={() => { setEditingClient(c); setIsFormOpen(true); }} className="flex-1 sm:flex-none px-4 py-2 bg-brand-600/10 text-brand-400 rounded-xl hover:bg-brand-600/20 transition-all border border-brand-600/10 flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wide">
                        <Edit2 size={18} />
                        <span>{t.clients.card.editBtn}</span>
                      </button>
                      <button onClick={() => setClientToDelete(c)} className="flex-1 sm:flex-none px-4 py-2 bg-red-600/10 text-red-500 rounded-xl hover:bg-red-500/20 transition-all border border-red-500/10 flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wide">
                        <Trash2 size={18} />
                        <span>{t.clients.card.delBtn}</span>
                      </button>
                    </div>
                  </div>
                ))}
                {clients.length === 0 && (
                  <div className="text-center py-24 text-slate-600 font-black uppercase tracking-widest text-xs opacity-40">
                    <Users size={64} className="mx-auto mb-4" />
                    {t.clients.empty}
                  </div>
                )}
              </div>
            </div>
          )}

          {currentView === 'users' && !isBlocked && user.email === ADMIN_EMAIL && (
            <div className="max-w-5xl mx-auto space-y-8 animate-fade-in">
              <div className="flex justify-between items-center"><h2 className="text-3xl font-black text-white tracking-tighter uppercase">{t.resellers.title}</h2><span className="bg-slate-900/40 px-4 py-2 rounded-full text-xs font-black uppercase tracking-widest border border-slate-800 text-slate-400">Total: {appUsers.length}</span></div>
              <div className="bg-slate-900/40 rounded-[2.5rem] border border-slate-800 overflow-hidden shadow-2xl backdrop-blur-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-slate-950/40 text-slate-500 text-[10px] uppercase font-black tracking-[0.2em]">
                      <tr><th className="p-6">Revenda</th><th className="p-6">Status</th><th className="p-6">Vencimento</th><th className="p-6 text-right">Ações</th></tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {appUsers.map(appUser => (
                        <tr key={appUser.id} className="hover:bg-slate-800/20 transition-colors">
                          <td className="p-6">
                            <div className="font-black text-white text-lg tracking-tight">{appUser.name}</div>
                            <div className="text-xs text-slate-500 font-medium">{appUser.email}</div>
                          </td>
                          <td className="p-6">
                            <span className={`text-[10px] px-4 py-1.5 rounded-full font-black uppercase tracking-widest border ${appUser.status === 'active' ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'}`}>{appUser.status}</span>
                          </td>
                          <td className="p-6 text-sm font-bold text-slate-300">{new Date(appUser.subscriptionEnd).toLocaleDateString(dateLocale, { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                          <td className="p-6 text-right">
                            <div className="flex justify-end gap-2">
                              <button onClick={() => handleMessageAppUser(appUser)} className="p-3 bg-green-600/10 text-green-400 rounded-xl hover:bg-green-600/20 transition-all"><MessageCircle size={18} /></button>
                              <button onClick={() => { setAppUserToEdit(appUser); setIsEditAppUserModalOpen(true); }} className="p-3 bg-brand-600/10 text-brand-400 rounded-xl hover:bg-brand-600/20 transition-all"><Edit2 size={18} /></button>
                              <button onClick={() => setAppUserToDelete(appUser)} className="p-3 bg-red-600/10 text-red-400 rounded-xl hover:bg-red-600/20 transition-all"><Trash2 size={18} /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {currentView === 'renewal' && (
            <div className="max-w-2xl mx-auto animate-fade-in py-6 space-y-8">
              <div className="bg-gradient-to-br from-slate-900 to-indigo-950 rounded-[3rem] p-12 border border-brand-500/20 shadow-[0_20px_50px_rgba(0,0,0,0.5)] relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-64 h-64 bg-brand-500/10 rounded-full blur-[80px] -mr-32 -mt-32"></div>
                <div className="relative z-10">
                  <div className="w-20 h-20 bg-brand-500/20 rounded-3xl flex items-center justify-center text-brand-400 mb-8 border border-brand-500/30 group-hover:scale-110 transition-transform duration-500">
                    <CreditCard size={40} />
                  </div>
                  <h2 className="text-4xl font-black mb-4 tracking-tighter uppercase text-white">Renovar Gestão</h2>
                  <p className="text-slate-400 mb-8 font-medium leading-relaxed">{t.renewal.planDesc}</p>

                  <div className="bg-slate-950/50 p-6 rounded-3xl mb-8 border border-white/5 backdrop-blur-md">
                    <div className="flex justify-between items-center mb-4 border-b border-white/5 pb-4">
                      <span className="text-slate-400 text-[10px] uppercase font-black tracking-widest">Plano Ativo</span>
                      <p className="text-white font-bold text-lg uppercase tracking-tighter">Pro CRM Completo</p>
                    </div>
                    <div className="flex justify-between items-center">
                      <div className="space-y-1">
                        <span className="text-slate-400 text-[10px] uppercase font-black tracking-widest">{t.renewal.expiresAt}</span>
                        <p className={`text-xl font-black tracking-tighter ${new Date(user.trialEndsAt || '') < new Date() ? 'text-red-400' : 'text-green-400'}`}>
                          {user.trialEndsAt ? new Date(user.trialEndsAt).toLocaleDateString(dateLocale, { day: 'numeric', month: 'long', year: 'numeric' }) : '--/--/----'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-3xl font-black text-white tracking-tighter">R$ 26,90</p>
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">por mês</span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={handleRequestRenewal}
                    disabled={isProcessingPayment || showRenewalSuccess || (isTooEarlyToRenew && !isBlocked)}
                    className={`w-full font-black py-5 rounded-[1.5rem] transition-all flex items-center justify-center gap-3 text-lg shadow-2xl active:scale-[0.98] uppercase tracking-widest ${showRenewalSuccess
                      ? 'bg-green-500 text-white cursor-default scale-105 shadow-green-500/30 border border-green-400'
                      : (isTooEarlyToRenew && !isBlocked)
                        ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700 opacity-60'
                        : isProcessingPayment
                          ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                          : 'bg-white text-slate-950 hover:bg-brand-50'
                      }`}
                  >
                    {showRenewalSuccess ? (
                      <><PartyPopper size={24} className="animate-bounce" /> {t.renewal.successMsg}</>
                    ) : isProcessingPayment ? (
                      <Loader2 className="animate-spin" />
                    ) : (isTooEarlyToRenew && !isBlocked) ? (
                      <><Lock size={20} /> Disponível em {daysUntilExp - 5} dias</>
                    ) : (
                      <><CreditCard size={22} /> Renovar Agora</>
                    )}
                  </button>

                  {(isTooEarlyToRenew && !isBlocked) && !showRenewalSuccess && (
                    <p className="text-center mt-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">A renovação antecipada é permitida apenas 5 dias antes do vencimento.</p>
                  )}

                  {paymentMessage && (
                    <div className={`mt-6 p-4 rounded-2xl text-center font-bold animate-fade-in uppercase text-xs tracking-widest ${paymentMessage.type === 'success' ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
                      {paymentMessage.text}
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-slate-900/40 rounded-[2.5rem] border border-slate-800 overflow-hidden p-8 shadow-xl">
                <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-500 mb-6 flex items-center gap-2">
                  <FileText size={16} /> {t.renewal.history}
                </h3>

                {user.paymentHistory && user.paymentHistory.length > 0 ? (
                  <div className="space-y-3">
                    {user.paymentHistory.map((record) => (
                      <div key={record.id} className="bg-slate-950/50 p-4 rounded-2xl border border-slate-800 flex justify-between items-center hover:border-brand-500/20 transition-all group">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center text-green-500">
                            <CheckCircle size={20} />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-white group-hover:text-brand-400 transition-colors">{record.label}</p>
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{new Date(record.date).toLocaleDateString(dateLocale, { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                          </div>
                        </div>
                        <div className="text-right flex items-center gap-4">
                          <div>
                            <p className="text-sm font-black text-white">{record.amount.toLocaleString(dateLocale, { style: 'currency', currency: 'BRL' })}</p>
                            <span className="text-[10px] font-black uppercase tracking-widest text-green-500 bg-green-500/10 px-2 py-0.5 rounded-full">{t.renewal.paid}</span>
                          </div>
                          <button
                            onClick={() => handleDownloadReceipt(record)}
                            className="p-2 text-slate-500 hover:text-white transition-colors"
                            title="Baixar Recibo PDF"
                          >
                            <Download size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-slate-600 border-2 border-dashed border-slate-800 rounded-3xl">
                    <p className="text-xs font-black uppercase tracking-widest">Nenhum pagamento registrado.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {currentView === 'support' && !isBlocked && (
            <div className="max-w-md mx-auto text-center py-20 animate-fade-in">
              <div className="w-32 h-32 bg-slate-900/40 rounded-[2.5rem] flex items-center justify-center mx-auto mb-10 border border-slate-800 text-brand-400 shadow-2xl animate-float"><HelpCircle size={64} /></div>
              <h2 className="text-3xl font-black mb-4 uppercase tracking-tighter text-white">{t.support.title}</h2>
              <p className="text-slate-500 mb-12 font-medium">{t.support.desc}</p>
              <div className="space-y-4">
                <a href="https://t.me/tbiclientes" target="_blank" className="flex items-center justify-center gap-4 bg-sky-500 hover:bg-sky-400 text-white py-5 rounded-[1.5rem] font-black uppercase tracking-widest text-sm transition-all shadow-xl shadow-sky-500/20 active:scale-95"><Send size={24} /> Telegram Oficial</a>
                <a href="mailto:suporte@tbiclientes.com" className="flex items-center justify-center gap-4 bg-slate-900/40 border border-slate-800 text-slate-300 py-5 rounded-[1.5rem] font-black uppercase tracking-widest text-sm transition-all w-full hover:bg-slate-800 active:scale-95"><Mail size={24} /> Suporte via E-mail</a>
              </div>
            </div>
          )}

          {currentView === 'settings' && !isBlocked && (
            <div className="max-w-2xl mx-auto space-y-8 animate-fade-in">
              <h2 className="text-3xl font-black text-white tracking-tighter uppercase">{t.settings.title}</h2>

              <div className="bg-slate-900/40 p-8 rounded-[2rem] border border-slate-800 space-y-8 shadow-xl">
                <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-500 flex items-center gap-3"><UserCircle size={20} className="text-brand-400" /> {t.settings.profile}</h3>
                <div className="flex flex-col sm:flex-row items-center gap-8">
                  <div className="relative group cursor-pointer" onClick={() => profileInputRef.current?.click()}>
                    <div className="w-32 h-32 bg-slate-800 rounded-full flex items-center justify-center text-4xl font-black overflow-hidden border-4 border-slate-700 shadow-2xl group-hover:border-brand-500 transition-colors">
                      {user?.photo ? <img src={user.photo} className="w-full h-full object-cover" /> : user?.name?.charAt(0)}
                    </div>
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 rounded-full flex items-center justify-center transition-opacity">
                      <Camera className="text-white" size={32} />
                    </div>
                    <input ref={profileInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onloadend = async () => {
                          const photoData = reader.result as string;

                          const { error } = await supabase
                            .from('app_users')
                            .update({ photo: photoData })
                            .eq('email', user?.email);

                          if (!error) {
                            setUser({ ...user!, photo: photoData });
                          }
                        };
                        reader.readAsDataURL(file);
                      }
                    }} />
                  </div>
                  <div className="flex-1 w-full space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">{t.settings.displayName}</label>
                    <div className="flex gap-3">
                      <input type="text" value={isEditingProfile ? tempUserName : user?.name} readOnly={!isEditingProfile} onChange={e => setTempUserName(e.target.value)} className={`bg-slate-950/50 border border-slate-800 rounded-2xl px-5 py-4 text-white outline-none w-full transition-all font-bold ${isEditingProfile ? 'focus:ring-2 focus:ring-brand-500 ring-offset-slate-900' : 'opacity-70 text-slate-400'}`} />
                      {isEditingProfile ? (
                        <button onClick={async () => {
                          const newName = tempUserName || user?.name || '';

                          const { error } = await supabase
                            .from('app_users')
                            .update({ name: newName })
                            .eq('email', user?.email);

                          if (!error) {
                            setUser({ ...user!, name: newName });
                            setIsEditingProfile(false);
                          }
                        }} className="bg-brand-600 text-white px-5 rounded-2xl hover:bg-brand-500 transition-all shadow-lg shadow-brand-600/20 active:scale-95"><Check size={22} /></button>
                      ) : (
                        <button onClick={() => { setTempUserName(user?.name || ''); setIsEditingProfile(true); }} className="bg-slate-800 text-brand-400 px-5 rounded-2xl hover:bg-slate-700 transition-all border border-slate-700 active:scale-95"><Edit2 size={22} /></button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-slate-900/40 p-8 rounded-[2rem] border border-slate-800 shadow-xl">
                <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-500 mb-6 flex items-center gap-3"><Lock size={20} className="text-brand-400" /> {t.settings.security}</h3>
                <button onClick={() => setIsPasswordModalOpen(true)} className="w-full bg-slate-950/50 border border-slate-800 text-white py-5 rounded-2xl hover:bg-slate-900 transition-all font-black uppercase tracking-widest text-xs flex items-center justify-center gap-3 active:scale-[0.98]"><Lock size={18} /> {t.settings.changePassword}</button>
              </div>

              <div className="bg-slate-900/40 p-8 rounded-[2rem] border border-slate-800 shadow-xl">
                <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-500 mb-6 flex items-center gap-3"><Globe size={20} className="text-brand-400" /> {t.settings.language}</h3>
                <div className="grid grid-cols-3 gap-3">
                  {(['pt', 'en', 'es'] as const).map(lang => (
                    <button key={lang} onClick={() => setLanguage(lang)} className={`py-4 rounded-2xl font-black uppercase tracking-widest text-[10px] border-2 transition-all active:scale-95 ${language === lang ? 'bg-brand-600 border-brand-500 text-white shadow-xl shadow-brand-500/20' : 'bg-slate-950/50 border-slate-800 text-slate-500 hover:border-slate-700 hover:text-slate-300'}`}>{lang.toUpperCase()}</button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* MODALS */}
      <AiModal isOpen={!!aiClient} onClose={() => setAiClient(null)} client={aiClient} language={language} />
      <ClientForm isOpen={isFormOpen} onClose={() => setIsFormOpen(false)} onSave={async (c) => {
        if (!user) return;

        // Obter ID do usuário no Supabase
        const { data: dbUser } = await supabase.from('app_users').select('id').eq('email', user.email).single();
        if (!dbUser) return;

        const clientData = {
          name: c.name,
          email: c.email,
          phone: c.phone,
          plan: c.plan,
          price: c.price,
          status: c.status,
          expiration_date: c.expirationDate,
          app_image: c.appImage,
          notes: c.notes,
          app_user_id: dbUser.id
        };

        if (editingClient) {
          const { error } = await supabase.from('clients').update(clientData).eq('id', c.id);
          if (!error) setClients(prev => prev.map(old => old.id === c.id ? c : old));
        } else {
          const { data, error } = await supabase.from('clients').insert(clientData).select().single();
          if (!error && data) {
            setClients(prev => [{
              ...c,
              id: data.id
            }, ...prev]);
          }
        }
        setIsFormOpen(false);
      }} initialData={editingClient} initialDate={selectedCalendarDate} language={language} />
      {clientToDelete && <DeleteModal isOpen={!!clientToDelete} onClose={() => setClientToDelete(null)} onConfirm={async () => {
        const { error } = await supabase.from('clients').delete().eq('id', clientToDelete.id);
        if (!error) {
          setClients(clients.filter(c => c.id !== clientToDelete.id));
          setClientToDelete(null);
        }
      }} clientName={clientToDelete.name} language={language} />}
      {appUserToDelete && <DeleteModal isOpen={!!appUserToDelete} onClose={() => setAppUserToDelete(null)} onConfirm={async () => {
        const { error } = await supabase.from('app_users').delete().eq('id', appUserToDelete.id);
        if (!error) {
          setAppUsers(appUsers.filter(u => u.id !== appUserToDelete.id));
          setAppUserToDelete(null);
        }
      }} clientName={appUserToDelete.name} title="Excluir Revenda?" language={language} />}
      {appUserToEdit && <EditAppUserModal isOpen={isEditAppUserModalOpen} onClose={() => setIsEditAppUserModalOpen(false)} onSave={async (u) => {
        const { error } = await supabase.from('app_users').update({
          name: u.name,
          email: u.email,
          phone: u.phone,
          status: u.status,
          subscription_end: u.subscriptionEnd
        }).eq('id', u.id);

        if (!error) {
          setAppUsers(appUsers.map(old => old.id === u.id ? u : old));
          setIsEditAppUserModalOpen(false);
        }
      }} userToEdit={appUserToEdit} language={language} />}
      <PasswordModal isOpen={isPasswordModalOpen} onClose={() => setIsPasswordModalOpen(false)} onSave={() => alert('Senha alterada!')} language={language} />
    </div>
  );
}
