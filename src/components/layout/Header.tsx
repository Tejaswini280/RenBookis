import React, { useEffect, useState } from 'react';
import { Menu, Bell, Search, User, Camera, Shield, Building2, LogOut, Clock, MapPin, Coffee, ChevronDown, Sun, Moon, Palette } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useWorkSession } from '../../hooks/useWorkSession';
import { Button } from '../ui/Button';
import { useTheme } from '../ui/ThemeProvider';
import { api } from '../../lib/api';
import { useNavigate } from 'react-router-dom';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { config } from '../../lib/config';
import { GlobalSearch } from '../search/GlobalSearch';
import { MFA } from '../auth/MFA';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/Select';
import { SessionConflictResolver } from '../sessions/SessionConflictResolver';
import { OfflineStatusBadge } from '../ui/OfflineIndicator';

interface HeaderProps {
  onMenuClick: () => void;
}


export const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
  const { theme, variant, setTheme, toggleVariant } = useTheme();
  const { currentSession, isLoggedIn, isLoading: sessionLoading, login, logout: workLogout, getSessionDuration, isIdle, currentTime, hasSessionConflict, checkActiveSession } = useWorkSession();
  const [apiOnline, setApiOnline] = useState<boolean>(true);
  const [searchEnabled, setSearchEnabled] = useState<boolean>(true);
  const [isProfileOpen, setProfileOpen] = useState(false);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const [isConflictResolverOpen, setIsConflictResolverOpen] = useState(false);
  const [profileDraft, setProfileDraft] = useState({ 
    name: '', 
    email: '', 
    phone: '', 
    designation: '', 
    avatar: '',
    dateOfBirth: '',
    nationality: '',
    maritalStatus: '',
    address: '',
    country: ''
  });
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isMobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isGlobalSearchOpen, setIsGlobalSearchOpen] = useState(false);
  const [isMFAOpen, setIsMFAOpen] = useState(false);
  const [activeProfileTab, setActiveProfileTab] = useState<'profile' | 'password' | 'mfa'>('profile');
  const [companies, setCompanies] = useState<Array<{id: string, name: string}>>([]);
  const [currentCompany, setCurrentCompany] = useState<{id: string, name: string} | null>(null);
  const [isSwitchingCompany, setIsSwitchingCompany] = useState(false);
  const [switchingMessage, setSwitchingMessage] = useState<string>('');
  const [isCompanyMenuOpen, setIsCompanyMenuOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    try {
      // Theme selection is now handled in the user dropdown menu
    } catch {}
  }, []);

  useEffect(() => {
    let active = true;
    const ping = async () => {
      try {
        const res = await fetch(`${config.apiBaseUrl}/health`);
        if (!active) return;
        setApiOnline(res.ok);
      } catch {
        if (!active) return;
        setApiOnline(false);
      }
    };
    ping();
    const id = setInterval(ping, 10000);
    return () => { active = false; clearInterval(id); };
  }, []);

  // Remove client-side search logic - now using GlobalSearch component

  // Keyboard shortcut for global search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (searchEnabled && (e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsGlobalSearchOpen(true);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [searchEnabled]);
  useEffect(() => {
    // preload profile when opening
    if (isProfileOpen) {
      (async () => {
        try {
          const data = await api.get('/users/me');
          setProfileDraft({
            name: data.user?.name || '',
            email: data.user?.email || '',
            phone: data.employee?.phone || '',
            designation: data.employee?.position || '',
            avatar: data.user?.avatar || '',
            dateOfBirth: data.employee?.dateOfBirth || '',
            nationality: data.employee?.nationality || '',
            maritalStatus: data.employee?.maritalStatus || '',
            address: data.employee?.address || '',
            country: data.employee?.country || '',
          });
        } catch {}
      })();
    }
  }, [isProfileOpen]);

  // Show session conflict resolver when conflicts are detected
  useEffect(() => {
    if (hasSessionConflict && !isConflictResolverOpen) {
      // Small delay to prevent immediate reopening and excessive API calls
      const timer = setTimeout(() => {
        setIsConflictResolverOpen(true);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [hasSessionConflict, isConflictResolverOpen]);

  // Load user preferences including search setting
  useEffect(() => {
    if (user) {
      const searchEnabledPref = localStorage.getItem(`renbooks_search_enabled_${user.id}`) !== 'false';
      setSearchEnabled(searchEnabledPref);
    }
  }, [user]);

  // Load companies for switching
  useEffect(() => {
    const loadCompanies = async () => {
      try {
        console.log('🔄 Loading companies...');
        // Try to get current company info first
        const currentCompanyData = await api.get('/companies/me');
        console.log('🔄 Current company data:', currentCompanyData);
        setCurrentCompany({
          id: currentCompanyData.id,
          name: currentCompanyData.name
        });

        // For SuperAdmin or users with multi-company access, get all accessible companies
        if (user?.isSuperAdmin) {
          const allCompanies = await api.get('/superadmin/companies');
          console.log('🔄 All companies:', allCompanies.companies);
          setCompanies(allCompanies.companies || []);
        } else {
          // For regular users, multi-company relationships not yet implemented
          // Just show current company
          setCompanies([currentCompanyData]);
        }
      } catch (error) {
        console.error('Failed to load companies:', error);
      }
    };

    if (user) {
      loadCompanies();
    }
  }, [user]);

  // Close user dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // Only close if the click is outside the user menu
      if (!(event.target as Element)?.closest('[data-user-menu]')) {
        setIsUserDropdownOpen(false);
      }
    };

    if (isUserDropdownOpen) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [isUserDropdownOpen]);

  // Close company switcher when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!(event.target as Element)?.closest('[data-company-switcher]')) {
        setIsCompanyMenuOpen(false);
      }
    };

    if (isCompanyMenuOpen) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [isCompanyMenuOpen]);

  // Animated timer badge component
  const TimerBadge = ({
    hours,
    minutes,
    seconds,
    size = 'md',
  }: { hours: number; minutes: number; seconds: number; size?: 'sm' | 'md' }) => {
    const [tick, setTick] = useState(false);

    useEffect(() => {
      setTick(true);
      const t = setTimeout(() => setTick(false), 180);
      return () => clearTimeout(t);
    }, [seconds]);

    const iconSize = size === 'sm' ? 'h-3 w-3' : 'h-4 w-4';
    const textSize = size === 'sm' ? 'text-xs' : 'text-sm';

    const containerClasses = size === 'sm'
      ? "flex items-center gap-2 px-2 py-1 rounded-lg border shadow-sm bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-900/10 border-blue-200 dark:border-blue-800 [data-theme='RedAIssa']:(from-[rgba(229,9,20,0.06)] to-[rgba(229,9,20,0.1)] border-[rgba(229,9,20,0.25)])"
      : "flex items-center gap-3 px-3 py-2 rounded-lg border shadow-sm bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-900/10 border-blue-200 dark:border-blue-800 [data-theme='RedAIssa']:(from-[rgba(229,9,20,0.06)] to-[rgba(229,9,20,0.1)] border-[rgba(229,9,20,0.25)])";

    const timeBase = `${textSize} font-semibold tabular-nums tracking-wide text-blue-700 dark:text-blue-300 [data-theme='RedAIssa']:(text-black dark:text-white)`;
    const secClasses = `${timeBase} transition-transform duration-150 ease-out ${tick ? 'scale-110' : ''}`;
    const colonOpacity = seconds % 2 === 0 ? 'opacity-40' : 'opacity-90';

    return (
      <div className={containerClasses}>
        <Clock className={`${iconSize} text-blue-600 dark:text-blue-400 [data-theme='RedAIssa']:text-[#E50914]`} />
        <div className="flex items-baseline gap-0.5">
          <span className={timeBase}>{hours.toString().padStart(2, '0')}</span>
          <span className={`${colonOpacity} ${textSize}`}>:</span>
          <span className={timeBase}>{minutes.toString().padStart(2, '0')}</span>
          <span className={`${colonOpacity} ${textSize}`}>:</span>
          <span className={secClasses}>{seconds.toString().padStart(2, '0')}</span>
        </div>
      </div>
    );
  };

  const saveProfile = async () => {
    setIsSavingProfile(true);
    try {
      const updated = await api.patch('/users/me', {
        name: profileDraft.name,
        phone: profileDraft.phone,
        designation: profileDraft.designation,
        avatar: profileDraft.avatar,
        dateOfBirth: profileDraft.dateOfBirth,
        nationality: profileDraft.nationality,
        maritalStatus: profileDraft.maritalStatus,
        address: profileDraft.address,
        country: profileDraft.country,
      });
      
      // Update local auth cache with new user data
      if (updated.user) {
        const nextUser = { ...user, ...updated.user };
        localStorage.setItem('renbooks_user', JSON.stringify(nextUser));
        
        // Force UI sync by dispatching storage event
        window.dispatchEvent(new StorageEvent('storage', { key: 'renbooks_user' }));
        
        // Show success message
        alert('Profile saved successfully!');
      }
      
      setProfileOpen(false);
    } catch (error) {
      console.error('Failed to save profile:', error);
      alert('Failed to save profile. Please try again.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Removed old keyboard handler - now using GlobalSearch component

  // Password change functionality
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  const changePassword = async () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordError('New passwords do not match');
      return;
    }

    if (passwordData.newPassword.length < 8) {
      setPasswordError('Password must be at least 8 characters long');
      return;
    }

    setIsChangingPassword(true);
    setPasswordError('');
    try {
      await api.post('/auth/change-password', {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
      });
      setPasswordSuccess('Password changed successfully!');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => setPasswordSuccess(''), 3000);
    } catch (error: any) {
      setPasswordError(error.response?.data?.error || 'Failed to change password');
    } finally {
      setIsChangingPassword(false);
    }
  };

  // Company switching function
  const switchCompany = async (companyId: string) => {

    if (!user?.isSuperAdmin) {
      alert('Company switching is only available for SuperAdmin users');
      return;
    }

    if (companyId === currentCompany?.id) {
      return; // Already on this company
    }

    setIsSwitchingCompany(true);
    const targetCompany = companies.find(c => c.id === companyId);
    setSwitchingMessage(`Switching to ${targetCompany?.name}...`);

    try {
      const response = await api.post('/superadmin/switch-company', { companyId });

      if (response.token && response.company) {
        // Store token securely with proper error handling
        localStorage.setItem('renbooks_token', response.token);

        // Store company switch context to prevent race conditions
        localStorage.setItem('renbooks_switch_company', JSON.stringify({
          id: response.company.id,
          name: response.company.name,
          switchedAt: Date.now(),
          tokenStored: true
        }));

        // Clear cached user data to ensure fresh authentication
        localStorage.removeItem('renbooks_user');
        localStorage.removeItem('renbooks_last_validation');

        // Update local state temporarily
        setCurrentCompany({
          id: response.company.id,
          name: response.company.name
        });

        setSwitchingMessage(`Successfully switched to ${response.company.name}! Reloading...`);


        // Small delay to ensure localStorage is properly committed
        setTimeout(() => {
          window.location.reload();
        }, 100);

      } else {
        throw new Error('Invalid response: missing token or company data');
      }

    } catch (error: any) {
      console.error('❌ Failed to switch company:', error);
      console.error('❌ Error details:', error.response?.data, error.response?.status);

      // Clear any partial switch data
      localStorage.removeItem('renbooks_switch_company');

      alert(`Failed to switch company: ${error.response?.data?.error || error.message || 'Unknown error'}`);
    } finally {
      setIsSwitchingCompany(false);
      setSwitchingMessage('');
    }
  };

  // Tab Components
  const ChangePasswordTab = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
          Change Password
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Update your password to keep your account secure.
        </p>
      </div>

      <div className="space-y-4">
        <Input
          label="Current Password"
          type="password"
          value={passwordData.currentPassword}
          onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
          required
        />
        <Input
          label="New Password"
          type="password"
          value={passwordData.newPassword}
          onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
          required
        />
        <Input
          label="Confirm New Password"
          type="password"
          value={passwordData.confirmPassword}
          onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
          required
        />

        {passwordError && (
          <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-sm text-red-600 dark:text-red-400">{passwordError}</p>
          </div>
        )}

        {passwordSuccess && (
          <div className="p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
            <p className="text-sm text-green-600 dark:text-green-400">{passwordSuccess}</p>
          </div>
        )}

        <Button
          onClick={changePassword}
          isLoading={isChangingPassword}
          className="w-full"
        >
          Change Password
        </Button>
      </div>
    </div>
  );

  const MFATab = ({ onMFAClick }: { onMFAClick: () => void }) => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
          Two-Factor Authentication
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Add an extra layer of security to your account.
        </p>
      </div>

      <Card>
        <div className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Shield className="h-8 w-8 text-blue-500 [data-theme='RedAIssa']:text-[#E50914]" />
              <div>
                <h4 className="font-medium text-gray-900 dark:text-gray-100">
                  Authenticator App
                </h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Use an authenticator app to generate verification codes
                </p>
              </div>
            </div>
            <Badge variant={user?.mfaEnabled ? 'success' : 'secondary'}>
              {user?.mfaEnabled ? 'Enabled' : 'Disabled'}
            </Badge>
          </div>

          <div className="mt-4">
            <Button
              onClick={onMFAClick}
              variant={user?.mfaEnabled ? 'secondary' : 'primary'}
              className="w-full"
            >
              {user?.mfaEnabled ? 'Manage MFA' : 'Enable MFA'}
            </Button>
          </div>
        </div>
      </Card>

      <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg [data-theme='RedAIssa']:(bg-[rgba(229,9,20,0.05)] dark:bg-[rgba(229,9,20,0.1)])">
        <h4 className="font-medium text-red-900 dark:text-red-100 mb-2 [data-theme='RedAIssa']:(text-black dark:text-white)">
          Why enable 2FA?
        </h4>
        <ul className="text-sm text-red-800 dark:text-red-200 space-y-1 [data-theme='RedAIssa']:(text-black/80 dark:text-white/80)">
          <li>• Protects against unauthorized access</li>
          <li>• Adds verification even if password is compromised</li>
          <li>• Works with popular authenticator apps</li>
        </ul>
      </div>
    </div>
  );

  return (
    <header className="bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 px-3 sm:px-4 py-2 sm:py-3 sticky top-0 z-40">
      <div className="flex items-center justify-between max-w-full">
        {/* Left side */}
        <div className="flex items-center flex-shrink-0">
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (onMenuClick) {
                onMenuClick();
              }
            }}

            className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 dark:hover:bg-slate-700 lg:hidden rounded-lg transition-colors"
            aria-label="Open navigation menu"
          >
            <Menu className="h-6 w-6" />
          </button>

          {/* Mobile search trigger */}
          {searchEnabled && (
            <button
              onClick={() => setMobileSearchOpen(true)}
              className="ml-1 p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 dark:hover:bg-slate-700 lg:hidden rounded-lg transition-colors"
              aria-label="Open search"
            >
              <Search className="h-6 w-6" />
            </button>
          )}

          {searchEnabled && (
            <button
              onClick={() => setIsGlobalSearchOpen(true)}
              className="hidden lg:flex ml-4 items-center gap-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 dark:hover:bg-slate-700 px-3 py-2 rounded-lg whitespace-nowrap border-0 bg-transparent cursor-pointer transition-colors duration-200 flex-shrink-0"
              aria-label="Search"
            >
              <Search className="h-4 w-4 flex-shrink-0" />
              <span className="text-sm whitespace-nowrap">Search...</span>
              <kbd className="hidden xl:inline-flex items-center px-1.5 py-0.5 text-xs font-medium text-gray-500 bg-gray-100 border border-gray-300 rounded whitespace-nowrap flex-shrink-0">
                ⌘K
              </kbd>
            </button>
          )}

          {/* Company Switcher */}
          {companies.length > 1 && (
            <div className="hidden lg:block ml-4">
              <div className="relative" data-company-switcher>
                <div
                  className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-gray-900 dark:text-gray-100 w-48 cursor-pointer flex items-center justify-between"
                  onClick={() => setIsCompanyMenuOpen(prev => !prev)}
                  aria-haspopup="listbox"
                  aria-expanded={isCompanyMenuOpen}
                >
                  <span className="truncate">
                    {switchingMessage || currentCompany?.name || 'Select Company'}
                  </span>
                  <div className="flex items-center space-x-2">
                    {isSwitchingCompany ? (
                      <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <Building2 className="h-4 w-4 text-gray-500" />
                    )}
                  </div>
                </div>
                {isCompanyMenuOpen && !isSwitchingCompany && !switchingMessage && (
                  <div className="absolute top-full mt-1 w-48 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg shadow-lg z-50 max-h-60 overflow-y-auto">
                    {companies.map((company) => (
                      <button
                        key={company.id}
                        onClick={() => {
                          setIsCompanyMenuOpen(false);
                          switchCompany(company.id);
                        }}
                        className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-slate-700 focus:outline-none focus:bg-blue-100 dark:focus:bg-blue-900 flex items-center space-x-2"
                      >
                        <Building2 className="h-4 w-4 text-gray-500 flex-shrink-0" />
                        <span className="truncate">{company.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right side */}
        <div className="flex items-center space-x-2 sm:space-x-4">
          {/* Work Session Status */}
          {user && (
            <div className="hidden lg:flex items-center space-x-3">
              {isLoggedIn ? (
                <div className="flex items-center space-x-3">
                  <div className="flex items-center space-x-2 px-3 py-2 rounded-lg border shadow-sm bg-gradient-to-r from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-900/10 border-green-200 dark:border-green-800">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-sm font-medium text-green-700 dark:text-green-300">
                      Clocked In
                    </span>
                  </div>
                  {getSessionDuration() && (
                    <TimerBadge
                      hours={getSessionDuration()!.hours}
                      minutes={getSessionDuration()!.minutes}
                      seconds={getSessionDuration()!.seconds || 0}
                      size="md"
                    />
                  )}
                  {currentSession?.geoLocation?.city && (
                    <div className="flex items-center space-x-1 px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded-md">
                      <MapPin className="h-3 w-3 text-gray-500" />
                      <span className="text-xs text-gray-600 dark:text-gray-400">{currentSession.geoLocation.city}</span>
                    </div>
                  )}
                  {isIdle && (
                    <Badge variant="warning" size="sm" >
                      <Coffee className="h-3 w-3 mr-1" />
                      <span>Idle - Timer Paused</span>
                    </Badge>
                  )}
                </div>
              ) : (
                <div className="flex items-center space-x-2 px-3 py-2 rounded-lg border shadow-sm bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 border-gray-200 dark:border-gray-700">
                  <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                    Off Duty
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Offline Status */}
          <div className="hidden md:block">
            <OfflineStatusBadge />
          </div>

          {/* Work Session Button - Mobile */}
          {user && (
            <div className="lg:hidden flex items-center space-x-2">
              {isLoggedIn && getSessionDuration() && (
                <TimerBadge
                  hours={getSessionDuration()!.hours}
                  minutes={getSessionDuration()!.minutes}
                  seconds={getSessionDuration()!.seconds || 0}
                  size="sm"
                />
              )}
              <Button
                variant={isLoggedIn ? "secondary" : "primary"}
                size="sm"
                onClick={isLoggedIn ? workLogout : login}
                disabled={sessionLoading}
                className="flex items-center justify-center space-x-1 flex-nowrap"
              >
                {sessionLoading ? (
                  <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                ) : isLoggedIn ? (
                  <LogOut className="h-4 w-4" />
                ) : (
                  <Clock className="h-4 w-4" />
                )}
                <span className="hidden sm:inline">
                  {isLoggedIn ? 'Clock Out' : 'Clock In'}
                </span>
                <span className="sm:hidden">
                  {isLoggedIn ? 'Out' : 'In'}
                </span>
              </Button>
            </div>
          )}

          {/* Work Session Button - Desktop */}
          {user && (
            <Button
              variant={isLoggedIn ? "primary" : "primary"}
              size="sm"
              onClick={isLoggedIn ? workLogout : login}
              disabled={sessionLoading}
              className="hidden lg:flex items-center justify-center space-x-2 flex-nowrap"
            >
              {sessionLoading ? (
                <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              ) : isLoggedIn ? (
                <>
                  <LogOut className="h-4 w-4" />
                  <span>Clock Out</span>
                </>
              ) : (
                <>
                  <Clock className="h-4 w-4" />
                  <span>Clock In</span>
                </>
              )}
            </Button>
          )}

          {/* API health - hidden on mobile */}
          <span className={`hidden md:inline-flex items-center px-2 py-1 rounded-full text-xs ${
            apiOnline ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' : 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'
          }`}>
            <span className="hidden lg:inline">{apiOnline ? 'API Online' : 'API Offline'}</span>
            <span className="lg:hidden">{apiOnline ? 'Online' : 'Offline'}</span>
          </span>

          {/* Notifications */}
          <button
            onClick={() => setIsNotificationsOpen(true)}
            className="relative p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
            aria-label="Notifications"
          >
            <Bell className="h-5 w-5 sm:h-6 sm:w-6" />
            <span className="absolute top-1 right-1 h-2 w-2 bg-red-500 rounded-full"></span>
          </button>

          {/* User menu */}
          <div className="flex items-center relative" data-user-menu>
            <button
              onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
              className="flex items-center space-x-2 sm:space-x-3 hover:bg-gray-50 dark:hover:bg-slate-700 rounded-lg p-2 transition-colors min-w-0"
              aria-label="User menu"
              aria-expanded={isUserDropdownOpen}
              aria-haspopup="true"
            >
              <img
                src={(() => {
                  if (!user?.avatar) {
                    return `https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=100&h=100`;
                  }
                  if (user.avatar.startsWith('http')) {
                    return user.avatar;
                  }
                  // Construct full URL for avatar
                  return `${config.apiBaseUrl.replace('/api', '')}${user.avatar}`;
                })()}
                alt={user?.name || 'User'}
                className="h-8 w-8 rounded-full object-cover"
                crossOrigin="anonymous"
                onError={(e) => {
                  e.currentTarget.src = `https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=100&h=100`;
                }}
              />
              <div className="hidden md:block">
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{user?.name}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{user?.role}</p>
              </div>
              <ChevronDown className="h-4 w-4 text-gray-500" />
            </button>

            {/* User Dropdown Menu */}
            {isUserDropdownOpen && (
              <div
                className="absolute top-full mt-1 right-0 z-50 w-64 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-600 rounded-lg shadow-lg py-1"
                onClick={(e) => e.stopPropagation()}
              >
                {/* User Info Header */}
                <div className="px-4 py-3 border-b border-gray-200 dark:border-slate-600">
                  <div className="flex items-center space-x-3">
                    <img
                      src={(() => {
                        if (!user?.avatar) {
                          return `https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=100&h=100`;
                        }
                        if (user.avatar.startsWith('http')) {
                          return user.avatar;
                        }
                        // Construct full URL for avatar
                        return `${config.apiBaseUrl.replace('/api', '')}${user.avatar}`;
                      })()}
                      alt={user?.name || 'User'}
                      className="h-10 w-10 rounded-full object-cover"
                      crossOrigin="anonymous"
                      onError={(e) => {
                        e.currentTarget.src = `https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=100&h=100`;
                      }}
                    />
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{user?.name}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{user?.role}</p>
                    </div>
                  </div>
                </div>

                {/* Menu Items */}
                <div className="py-1">
                  <button
                    onClick={() => {
                      setIsUserDropdownOpen(false);
                      // Open the full profile modal
                      setProfileOpen(true);
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors duration-150 flex items-center space-x-2"
                  >
                    <User className="h-4 w-4" />
                    <span className="text-sm">Profile Settings</span>
                  </button>

                  {/* Theme Selection in Dropdown */}
                  <div className="px-4 py-2">
                    <div className="space-y-3">
                      <div className="text-sm font-medium text-gray-700 dark:text-gray-300">Color Theme</div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => setTheme('default')}
                          className={`px-3 py-1 rounded-md text-sm transition-colors ${
                            theme === 'default'
                              ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400'
                          }`}
                        >
                          Default
                        </button>
                        <button
                          onClick={() => setTheme('RedAIssa')}
                          className={`px-3 py-1 rounded-md text-sm transition-colors ${
                            theme === 'RedAIssa'
                              ? 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400'
                          }`}
                        >
                          RedAIssa
                        </button>
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => toggleVariant()}
                          className="px-3 py-1 rounded-md text-sm bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400 transition-colors flex items-center gap-2"
                        >
                          {variant === 'light' ? (
                            <>
                              <Moon className="w-4 h-4" />
                              <span>Dark Mode</span>
                            </>
                          ) : (
                            <>
                              <Sun className="w-4 h-4" />
                              <span>Light Mode</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-gray-200 dark:border-slate-600 my-1"></div>

                  <button
                    onClick={() => {
                      setIsUserDropdownOpen(false);
                      logout();
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors duration-150 flex items-center space-x-2 text-red-600 dark:text-red-400"
                  >
                    <LogOut className="h-4 w-4" />
                    <span className="text-sm">Sign out</span>
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>
      </div>

      {/* Profile Modal */}
      <Modal isOpen={isProfileOpen} onClose={() => setProfileOpen(false)} title="User Profile" size="xl">
        {/* Tab Navigation */}
        <div className="border-b border-gray-200 dark:border-slate-700 mb-6">
          <nav className="flex space-x-8">
            {[
              { id: 'profile', label: 'Profile', icon: User },
              { id: 'password', label: 'Password', icon: Shield },
              { id: 'mfa', label: 'Security', icon: Shield },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveProfileTab(tab.id as any)}
                className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm ${
                  activeProfileTab === tab.id
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400 [data-theme="RedAIssa"]:(border-[#E50914] text-[#E50914])'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                }`}
              >
                <tab.icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="space-y-6">
          {activeProfileTab === 'profile' && (
          <>
          <div className="flex items-center space-x-6">
            {/* Avatar Section */}
            <div className="relative">
              <div className="w-24 h-24 rounded-full overflow-hidden bg-gray-200">
                {profileDraft.avatar ? (
                  <img 
                    src={(() => {
                      if (profileDraft.avatar.startsWith('http')) {
                        return profileDraft.avatar;
                      }
                      // Construct full URL for avatar
                      return `${config.apiBaseUrl.replace('/api', '')}${profileDraft.avatar}`;
                    })()}
                    alt={profileDraft.name}
                    className="w-full h-full object-cover"
                    crossOrigin="anonymous"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                      e.currentTarget.nextElementSibling?.classList.remove('hidden');
                    }}
                  />
                ) : null}
                <div className={`w-full h-full flex items-center justify-center text-gray-500 ${profileDraft.avatar ? 'hidden' : ''}`}>
                  <User className="w-12 h-12" />
                </div>
              </div>
              <button
                onClick={() => document.getElementById('avatar-upload')?.click()}
                disabled={isUploadingAvatar}
                className="absolute -bottom-2 -right-2 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {isUploadingAvatar ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Camera className="w-4 h-4" />
                )}
              </button>
              <input
                id="avatar-upload"
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  
                  setIsUploadingAvatar(true);
                  try {
                    // Use the dedicated avatar upload endpoint
                    const response = await api.upload('/files/upload/avatar', file);

                    // Update the profile draft immediately
                    setProfileDraft(prev => ({ ...prev, avatar: response.url }));

                    // Also update the user context immediately
                    const updatedUser = { ...user, avatar: response.url };
                    localStorage.setItem('renbooks_user', JSON.stringify(updatedUser));

                    // Force UI update
                    window.dispatchEvent(new StorageEvent('storage', { key: 'renbooks_user' }));

                    // Immediately save the avatar to the database
                    try {
                      await api.patch('/users/me', { avatar: response.url });
                    } catch (dbError) {
                      console.error('Failed to save avatar to database:', dbError);
                    }
                    
                  } catch (error) {
                    console.error('Failed to upload avatar:', error);
                    alert('Failed to upload avatar. Please try again.');
                  } finally {
                    setIsUploadingAvatar(false);
                  }
                }}
                className="hidden"
              />
            </div>
            
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{profileDraft.name}</h2>
              <p className="text-gray-600 dark:text-gray-300">{profileDraft.designation}</p>
              <div className="flex items-center space-x-4 mt-2">
                <Badge variant="secondary">{user?.role}</Badge>
                <Badge variant="success">Active</Badge>
              </div>
            </div>
          </div>

          <Card>
            {/* Basic Information */}
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Basic Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input 
                label="Name" 
                value={profileDraft.name} 
                onChange={(e) => setProfileDraft({ ...profileDraft, name: e.target.value })} 
                required 
              />
              <Input 
                label="Email" 
                value={profileDraft.email} 
                readOnly 
              />
              <Input 
                label="Phone" 
                value={profileDraft.phone} 
                onChange={(e) => setProfileDraft({ ...profileDraft, phone: e.target.value })} 
              />
              <Input 
                label="Designation" 
                value={profileDraft.designation} 
                onChange={(e) => setProfileDraft({ ...profileDraft, designation: e.target.value })} 
              />
            </div>
          </Card>

          {/* Additional Fields */}
          <Card>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Additional Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input 
                label="Date of Birth" 
                type="date"
                value={profileDraft.dateOfBirth || ''} 
                onChange={(e) => setProfileDraft({ ...profileDraft, dateOfBirth: e.target.value })} 
              />
              <Input 
                label="Nationality" 
                value={profileDraft.nationality || ''} 
                onChange={(e) => setProfileDraft({ ...profileDraft, nationality: e.target.value })} 
              />
              <Input 
                label="Marital Status" 
                value={profileDraft.maritalStatus || ''} 
                onChange={(e) => setProfileDraft({ ...profileDraft, maritalStatus: e.target.value })} 
              />
              <Input 
                label="Country" 
                value={profileDraft.country || ''} 
                onChange={(e) => setProfileDraft({ ...profileDraft, country: e.target.value })} 
              />
            </div>
            <div className="mt-4">
              <Input 
                label="Address" 
                value={profileDraft.address || ''} 
                onChange={(e) => setProfileDraft({ ...profileDraft, address: e.target.value })} 
                placeholder="Enter full address"
              />
            </div>
          </Card>

          <div className="flex justify-end space-x-3">
            <Button variant="secondary" onClick={() => setProfileOpen(false)}>Cancel</Button>
            <Button onClick={saveProfile} isLoading={isSavingProfile}>Save Changes</Button>
          </div>
          </>
          )}
          {activeProfileTab === 'password' && (
            <ChangePasswordTab />
          )}
          {activeProfileTab === 'mfa' && (
            <MFATab onMFAClick={() => setIsMFAOpen(true)} />
          )}
        </div>
      </Modal>

      {/* Global Search Modal */}
      <GlobalSearch
        isOpen={isGlobalSearchOpen}
        onClose={() => setIsGlobalSearchOpen(false)}
        onResultClick={(result) => {
          setIsGlobalSearchOpen(false);
          navigate(result.url);
        }}
      />

      {/* Mobile Search Modal - Now redirects to GlobalSearch */}
      <Modal isOpen={isMobileSearchOpen} onClose={() => setMobileSearchOpen(false)} title="Search" size="md">
        <div className="text-center py-8">
          <Search className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <h3 className="text-lg font-medium mb-2">Enhanced Search</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
            Use our powerful search feature to find expenses, employees, projects, and more.
          </p>
          <Button onClick={() => {
            setMobileSearchOpen(false);
            setIsGlobalSearchOpen(true);
          }}>
            Open Advanced Search
          </Button>
        </div>
      </Modal>

      {/* Notifications Modal */}
      <Modal isOpen={isNotificationsOpen} onClose={() => setIsNotificationsOpen(false)} title="Notifications" size="md">
        <div className="space-y-4">
          <div className="text-center py-8 text-gray-500">
            <Bell className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <h3 className="text-lg font-medium mb-2">No New Notifications</h3>
            <p className="text-sm">You're all caught up! Check back later for updates.</p>
          </div>
          
          {/* Example notifications for demo */}
          <div className="space-y-3">
            <div className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
              <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">New expense submitted</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Amount: $150.00</p>
                <p className="text-xs text-gray-400 mt-1">2 hours ago</p>
              </div>
            </div>
            
            <div className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
              <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0"></div>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Invoice approved</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Invoice #INV-001 has been approved</p>
                <p className="text-xs text-gray-400 mt-1">1 day ago</p>
              </div>
            </div>
          </div>
        </div>
      </Modal>

      {/* MFA Modal */}
      <Modal isOpen={isMFAOpen} onClose={() => setIsMFAOpen(false)} title="Two-Factor Authentication">
        <MFA
          isEnabled={user?.mfaEnabled as boolean || false}
          onClose={() => setIsMFAOpen(false)}
          onSuccess={() => {
            // Refresh user data
            window.location.reload();
          }}
        />
      </Modal>

      {/* Session Conflict Resolver */}
      <SessionConflictResolver
        isOpen={isConflictResolverOpen || hasSessionConflict}
        onClose={() => setIsConflictResolverOpen(false)}
        onResolved={() => {
          setIsConflictResolverOpen(false);
          // Refresh current session state after conflicts are resolved
          try { checkActiveSession(); } catch {}
        }}
      />
    </header>
  );
};