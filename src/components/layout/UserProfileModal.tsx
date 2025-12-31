import React, { useState, useEffect, useRef } from 'react';
import {
  User,
  GraduationCap,
  Briefcase,
  Heart,
  Phone,
  Music,
  Camera,
  Mail,
  MapPin,
  Star
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { api } from '../../lib/api';
import { config } from '../../lib/config';

interface UserProfileData {
  // Basic Info
  name: string;
  email: string;
  phone: string;
  designation: string;
  avatar: string;
  
  // Personal Info
  dateOfBirth: string;
  nationality: string;
  maritalStatus: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  
  // Education
  education: Array<{
    id: string;
    institution: string;
    degree: string;
    field: string;
    startDate: string;
    endDate: string;
    gpa?: string;
    honors?: string;
  }>;
  
  // Professional Experience
  professional: Array<{
    id: string;
    company: string;
    position: string;
    startDate: string;
    endDate: string;
    description: string;
    achievements: string[];
  }>;
  
  // Emergency Contacts
  emergency: Array<{
    id: string;
    name: string;
    relationship: string;
    phone: string;
    email: string;
    address: string;
    isPrimary: boolean;
  }>;
  
  // Hobbies & Interests
  hobbies: Array<{
    id: string;
    name: string;
    category: string;
    description: string;
    skillLevel: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
  }>;
}

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: any;
  onSave: (data: UserProfileData) => Promise<void>;
  isLoading?: boolean;
}

const tabs = [
  { id: 'overview', label: 'Overview', icon: User },
  { id: 'education', label: 'Education', icon: GraduationCap },
  { id: 'professional', label: 'Professional', icon: Briefcase },
  { id: 'personal', label: 'Personal', icon: Heart },
  { id: 'emergency', label: 'Emergency', icon: Phone },
  { id: 'hobbies', label: 'Hobbies', icon: Music },
];

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  onClose,
  user,
  onSave,
  isLoading = false
}) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [isEditing, setIsEditing] = useState(false);
  const [profileData, setProfileData] = useState<UserProfileData>({
    name: '',
    email: '',
    phone: '',
    designation: '',
    avatar: '',
    dateOfBirth: '',
    nationality: '',
    maritalStatus: '',
    address: '',
    city: '',
    state: '',
    zipCode: '',
    country: '',
    education: [],
    professional: [],
    emergency: [],
    hobbies: []
  });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'education' | 'professional' | 'emergency' | 'hobby'>('education');
  const [editingItem, setEditingItem] = useState<any>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize data from user and linked employee
  useEffect(() => {
    if (user) {
      // If user has an employee relationship, fetch employee data
      const initializeProfile = async () => {
        try {
          // Get user with employee relationship
          const response = await fetch(`${config.apiBaseUrl}/users/${user.id}`, {
            headers: {
              // Token handled via httpOnly cookie
              'Content-Type': 'application/json'
            }
          });

          if (response.ok) {
            const userWithEmployee = await response.json();

            setProfileData({
              name: userWithEmployee.name || user.name || '',
              email: userWithEmployee.email || user.email || '',
              phone: userWithEmployee.employee?.phone || user.phone || '',
              designation: userWithEmployee.role || user.role || '',
              avatar: userWithEmployee.avatar || '',
              dateOfBirth: userWithEmployee.employee?.dateOfBirth || '',
              nationality: userWithEmployee.employee?.nationality || '',
              maritalStatus: userWithEmployee.employee?.maritalStatus || '',
              address: userWithEmployee.employee?.address || '',
              city: userWithEmployee.employee?.city || '',
              state: userWithEmployee.employee?.state || '',
              zipCode: userWithEmployee.employee?.zipCode || '',
              country: userWithEmployee.employee?.country || '',
              education: userWithEmployee.employee?.education || [],
              professional: userWithEmployee.employee?.professional || [],
              emergency: [], // Emergency contacts are handled via direct fields now
              hobbies: userWithEmployee.employee?.hobbies || [],
            });
          } else {
            // Fallback to user data only
            setProfileData({
              name: user.name || '',
              email: user.email || '',
              phone: user.phone || '',
              designation: user.designation || user.role || '',
              avatar: user.avatar || '',
              dateOfBirth: '',
              nationality: '',
              maritalStatus: '',
              address: '',
              city: '',
              state: '',
              zipCode: '',
              country: '',
              education: [],
              professional: [],
              emergency: [],
              hobbies: [],
            });
          }
        } catch (error) {
          console.error('Failed to fetch user profile data:', error);
          // Fallback to basic user data
          setProfileData({
            name: user.name || '',
            email: user.email || '',
            phone: user.phone || '',
            designation: user.designation || user.role || '',
            avatar: user.avatar || '',
            dateOfBirth: '',
            nationality: '',
            maritalStatus: '',
            address: '',
            city: '',
            state: '',
            zipCode: '',
            country: '',
            education: [],
            professional: [],
            emergency: [],
            hobbies: [],
          });
        }
      };

      initializeProfile();
    }
  }, [user]);

  const handleSave = async () => {
    try {
      await onSave(profileData);
      setIsEditing(false);
    } catch (error) {
      console.error('Failed to update profile:', error);
    }
  };

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploadingAvatar(true);
    try {
      // Use the dedicated avatar upload endpoint
      const response = await api.upload('/files/upload/avatar', file);
      console.log('Avatar upload response:', response);
      
      setProfileData(prev => ({
        ...prev,
        avatar: response.url
      }));
    } catch (error) {
      console.error('Failed to upload avatar:', error);
      alert('Failed to upload avatar. Please try again.');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleAddItem = (type: typeof modalType) => {
    setModalType(type);
    setEditingItem(null);
    setIsModalOpen(true);
  };

  const handleEditItem = (type: typeof modalType, item: any) => {
    setModalType(type);
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const handleDeleteItem = async (type: string, itemId: string) => {
    setProfileData(prev => {
      const currentArray = prev[type as keyof UserProfileData];
      if (Array.isArray(currentArray)) {
        return {
          ...prev,
          [type]: currentArray.filter((item: any) => item.id !== itemId)
        };
      }
      return prev;
    });
  };

  const handleModalSave = (item: any) => {
    if (editingItem) {
      // Edit existing item
      setProfileData(prev => {
        const currentArray = prev[modalType as keyof UserProfileData];
        if (Array.isArray(currentArray)) {
          return {
            ...prev,
            [modalType]: currentArray.map((existingItem: any) => 
              existingItem.id === editingItem.id ? { ...existingItem, ...item } : existingItem
            )
          };
        }
        return prev;
      });
    } else {
      // Add new item
      const newItem = { ...item, id: Date.now().toString() };
      setProfileData(prev => {
        const currentArray = prev[modalType as keyof UserProfileData];
        if (Array.isArray(currentArray)) {
          return {
            ...prev,
            [modalType]: [...currentArray, newItem]
          };
        }
        return prev;
      });
    }
    setIsModalOpen(false);
  };

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Avatar Section */}
      <div className="flex items-center space-x-6">
        <div className="relative">
          <div className="w-24 h-24 rounded-full overflow-hidden bg-gray-200">
            {profileData.avatar ? (
              <img 
                src={(() => {
                  if (profileData.avatar.startsWith('http')) {
                    return profileData.avatar;
                  }
                  // Handle both API route and static file URLs
                  if (profileData.avatar.startsWith('/uploads/')) {
                    // Static file URL - construct full URL
                    const avatarUrl = `${config.apiBaseUrl.replace('/api', '')}${profileData.avatar}`;
                    console.log('UserProfileModal static avatar URL:', avatarUrl);
                    return avatarUrl;
                  } else {
                    // API route URL - use the full API URL (profileData.avatar already starts with /api)
                    const avatarUrl = `${config.apiBaseUrl.replace('/api', '')}${profileData.avatar}`;
                    console.log('UserProfileModal avatar URL:', avatarUrl);
                    return avatarUrl;
                  }
                })()}
                alt={profileData.name}
                className="w-full h-full object-cover"
                crossOrigin="anonymous"
                onError={(e) => {
                  console.log('UserProfileModal avatar image failed to load:', e.currentTarget.src);
                  e.currentTarget.style.display = 'none';
                  e.currentTarget.nextElementSibling?.classList.remove('hidden');
                }}
              />
            ) : null}
            <div className={`w-full h-full flex items-center justify-center text-gray-500 ${profileData.avatar ? 'hidden' : ''}`}>
              <User className="w-12 h-12" />
            </div>
          </div>
          {isEditing && (
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploadingAvatar}
              className="absolute -bottom-2 -right-2 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center hover:bg-blue-700 transition-colors"
            >
              {isUploadingAvatar ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Camera className="w-4 h-4" />
              )}
            </button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleAvatarUpload}
            className="hidden"
          />
        </div>
        
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{profileData.name}</h2>
          <p className="text-gray-600 dark:text-gray-300">{profileData.designation}</p>
          <div className="flex items-center space-x-4 mt-2">
            <Badge variant="secondary">{user?.role}</Badge>
            <Badge variant="success">Active</Badge>
            {user?.employeeId && (
              <Badge variant="primary">Employee Profile Linked</Badge>
            )}
          </div>
          {user?.employeeId && (
            <div className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              <span className="font-medium">Employee ID:</span> {user.employeeId}
            </div>
          )}
        </div>
      </div>

      {/* Contact Information */}
      <Card>
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <Mail className="w-5 h-5 mr-2" />
          Contact Information
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            {isEditing ? (
              <Input value={profileData.email} readOnly />
            ) : (
              <p className="text-gray-900 dark:text-gray-100">{profileData.email}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
            {isEditing ? (
              <Input 
                value={profileData.phone} 
                onChange={(e) => setProfileData(prev => ({ ...prev, phone: e.target.value }))}
                placeholder="Enter phone number"
              />
            ) : (
              <p className="text-gray-900 dark:text-gray-100">{profileData.phone || 'Not provided'}</p>
            )}
          </div>
        </div>
      </Card>

      {/* Personal Information */}
      <Card>
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <Heart className="w-5 h-5 mr-2" />
          Personal Information
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
            {isEditing ? (
              <Input 
                type="date"
                value={profileData.dateOfBirth} 
                onChange={(e) => setProfileData(prev => ({ ...prev, dateOfBirth: e.target.value }))}
              />
            ) : (
              <p className="text-gray-900 dark:text-gray-100">{profileData.dateOfBirth || 'Not provided'}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nationality</label>
            {isEditing ? (
              <Input 
                value={profileData.nationality} 
                onChange={(e) => setProfileData(prev => ({ ...prev, nationality: e.target.value }))}
                placeholder="Enter nationality"
              />
            ) : (
              <p className="text-gray-900 dark:text-gray-100">{profileData.nationality || 'Not provided'}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Marital Status</label>
            {isEditing ? (
              <Input 
                value={profileData.maritalStatus} 
                onChange={(e) => setProfileData(prev => ({ ...prev, maritalStatus: e.target.value }))}
                placeholder="Enter marital status"
              />
            ) : (
              <p className="text-gray-900 dark:text-gray-100">{profileData.maritalStatus || 'Not provided'}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Country</label>
            {isEditing ? (
              <Input 
                value={profileData.country} 
                onChange={(e) => setProfileData(prev => ({ ...prev, country: e.target.value }))}
                placeholder="Enter country"
              />
            ) : (
              <p className="text-gray-900 dark:text-gray-100">{profileData.country || 'Not provided'}</p>
            )}
          </div>
        </div>
        
        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
          {isEditing ? (
            <Input 
              value={profileData.address} 
              onChange={(e) => setProfileData(prev => ({ ...prev, address: e.target.value }))}
              placeholder="Enter full address"
            />
          ) : (
            <p className="text-gray-900 dark:text-gray-100">{profileData.address || 'Not provided'}</p>
          )}
        </div>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <div className="flex items-center">
            <GraduationCap className="w-8 h-8 text-blue-600 mr-3" />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Education</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{profileData.education.length} entries</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center">
            <Briefcase className="w-8 h-8 text-green-600 mr-3" />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Experience</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{profileData.professional.length} entries</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center">
            <Music className="w-8 h-8 text-purple-600 mr-3" />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Hobbies</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{profileData.hobbies.length} entries</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );

  const renderEducation = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">Education History</h3>
        {isEditing && (
          <Button onClick={() => handleAddItem('education')} leftIcon={<GraduationCap className="w-4 h-4" />}>
            Add Education
          </Button>
        )}
      </div>
      
      {profileData.education.length === 0 ? (
        <Card>
          <div className="text-center py-8 text-gray-500">
            <GraduationCap className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>No education history added yet.</p>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {profileData.education.map((edu) => (
            <Card key={edu.id}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <h4 className="text-lg font-semibold text-gray-900">{edu.institution}</h4>
                    {edu.honors && (
                      <Badge variant="success">{edu.honors}</Badge>
                    )}
                  </div>
                  <p className="text-gray-600 mb-1">{edu.degree} in {edu.field}</p>
                  <p className="text-sm text-gray-500">
                    {edu.startDate} - {edu.endDate}
                    {edu.gpa && ` • GPA: ${edu.gpa}`}
                  </p>
                </div>
                {isEditing && (
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditItem('education', edu)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteItem('education', edu.id)}
                    >
                      Delete
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );

  const renderProfessional = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">Professional Experience</h3>
        {isEditing && (
          <Button onClick={() => handleAddItem('professional')} leftIcon={<Briefcase className="w-4 h-4" />}>
            Add Experience
          </Button>
        )}
      </div>
      
      {profileData.professional.length === 0 ? (
        <Card>
          <div className="text-center py-8 text-gray-500">
            <Briefcase className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>No professional experience added yet.</p>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {profileData.professional.map((exp) => (
            <Card key={exp.id}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <h4 className="text-lg font-semibold text-gray-900">{exp.company}</h4>
                    <Badge variant="secondary">{exp.position}</Badge>
                  </div>
                  <p className="text-sm text-gray-500 mb-2">
                    {exp.startDate} - {exp.endDate}
                  </p>
                  <p className="text-gray-600 mb-2">{exp.description}</p>
                  {exp.achievements.length > 0 && (
                    <div>
                      <p className="text-sm font-medium text-gray-700 mb-1">Key Achievements:</p>
                      <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                        {exp.achievements.map((achievement, index) => (
                          <li key={index}>{achievement}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
                {isEditing && (
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditItem('professional', exp)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteItem('professional', exp.id)}
                    >
                      Delete
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );

  const renderPersonal = () => (
    <div className="space-y-6">
      <Card>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Personal Details</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
            {isEditing ? (
              <Input 
                type="date"
                value={profileData.dateOfBirth} 
                onChange={(e) => setProfileData(prev => ({ ...prev, dateOfBirth: e.target.value }))}
              />
            ) : (
              <p className="text-gray-900 dark:text-gray-100">{profileData.dateOfBirth || 'Not provided'}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nationality</label>
            {isEditing ? (
              <Input 
                value={profileData.nationality} 
                onChange={(e) => setProfileData(prev => ({ ...prev, nationality: e.target.value }))}
                placeholder="Enter nationality"
              />
            ) : (
              <p className="text-gray-900 dark:text-gray-100">{profileData.nationality || 'Not provided'}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Marital Status</label>
            {isEditing ? (
              <Input 
                value={profileData.maritalStatus} 
                onChange={(e) => setProfileData(prev => ({ ...prev, maritalStatus: e.target.value }))}
                placeholder="Enter marital status"
              />
            ) : (
              <p className="text-gray-900 dark:text-gray-100">{profileData.maritalStatus || 'Not provided'}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Country</label>
            {isEditing ? (
              <Input 
                value={profileData.country} 
                onChange={(e) => setProfileData(prev => ({ ...prev, country: e.target.value }))}
                placeholder="Enter country"
              />
            ) : (
              <p className="text-gray-900 dark:text-gray-100">{profileData.country || 'Not provided'}</p>
            )}
          </div>
        </div>
        
        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Full Address</label>
          {isEditing ? (
            <div className="space-y-2">
              <Input 
                value={profileData.address} 
                onChange={(e) => setProfileData(prev => ({ ...prev, address: e.target.value }))}
                placeholder="Street address"
              />
              <div className="grid grid-cols-3 gap-2">
                <Input 
                  value={profileData.city} 
                  onChange={(e) => setProfileData(prev => ({ ...prev, city: e.target.value }))}
                  placeholder="City"
                />
                <Input 
                  value={profileData.state} 
                  onChange={(e) => setProfileData(prev => ({ ...prev, state: e.target.value }))}
                  placeholder="State"
                />
                <Input 
                  value={profileData.zipCode} 
                  onChange={(e) => setProfileData(prev => ({ ...prev, zipCode: e.target.value }))}
                  placeholder="ZIP Code"
                />
              </div>
            </div>
          ) : (
            <div className="text-gray-900 dark:text-gray-100">
              {profileData.address && <p>{profileData.address}</p>}
              {(profileData.city || profileData.state || profileData.zipCode) && (
                <p>{[profileData.city, profileData.state, profileData.zipCode].filter(Boolean).join(', ')}</p>
              )}
              {profileData.country && <p>{profileData.country}</p>}
            </div>
          )}
        </div>
      </Card>
    </div>
  );

  const renderEmergency = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Emergency Contacts</h3>
        {isEditing && (
          <Button onClick={() => handleAddItem('emergency')} leftIcon={<Phone className="w-4 h-4" />}>
            Add Contact
          </Button>
        )}
      </div>
      
      {profileData.emergency.length === 0 ? (
        <Card>
          <div className="text-center py-8 text-gray-500">
            <Phone className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>No emergency contacts added yet.</p>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {profileData.emergency.map((contact) => (
            <Card key={contact.id}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{contact.name}</h4>
                    <Badge variant="secondary">{contact.relationship}</Badge>
                    {contact.isPrimary && (
                      <Badge variant="success">Primary</Badge>
                    )}
                  </div>
                  <div className="space-y-1 text-sm text-gray-600 dark:text-gray-400">
                    <p><Phone className="w-3 h-3 inline mr-1" />{contact.phone}</p>
                    <p><Mail className="w-3 h-3 inline mr-1" />{contact.email}</p>
                    <p><MapPin className="w-3 h-3 inline mr-1" />{contact.address}</p>
                  </div>
                </div>
                {isEditing && (
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditItem('emergency', contact)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteItem('emergency', contact.id)}
                    >
                      Delete
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );

  const renderHobbies = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Hobbies & Interests</h3>
        {isEditing && (
          <Button onClick={() => handleAddItem('hobby')} leftIcon={<Music className="w-4 h-4" />}>
            Add Hobby
          </Button>
        )}
      </div>
      
      {profileData.hobbies.length === 0 ? (
        <Card>
          <div className="text-center py-8 text-gray-500">
            <Music className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>No hobbies added yet.</p>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {profileData.hobbies.map((hobby) => (
            <Card key={hobby.id}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{hobby.name}</h4>
                    <Badge variant="secondary">{hobby.category}</Badge>
                  </div>
                  <p className="text-gray-600 mb-2">{hobby.description}</p>
                  <div className="flex items-center space-x-1">
                    <span className="text-sm text-gray-500">Skill Level:</span>
                    <div className="flex space-x-1">
                      {['Beginner', 'Intermediate', 'Advanced', 'Expert'].map((level) => (
                        <Star
                          key={level}
                          className={`w-4 h-4 ${
                            level === hobby.skillLevel
                              ? 'text-yellow-500 fill-current'
                              : 'text-gray-300'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
                {isEditing && (
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditItem('hobby', hobby)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteItem('hobbies', hobby.id)}
                    >
                      Delete
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return renderOverview();
      case 'education':
        return renderEducation();
      case 'professional':
        return renderProfessional();
      case 'personal':
        return renderPersonal();
      case 'emergency':
        return renderEmergency();
      case 'hobbies':
        return renderHobbies();
      default:
        return renderOverview();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="User Profile" size="xl">
      <div className="flex flex-col max-h-[90vh]">
        {/* Tab Navigation */}
        <div className="border-b border-gray-200 dark:border-slate-700 flex-shrink-0">
          <nav className="-mb-px flex space-x-4 sm:space-x-8 overflow-x-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center space-x-1 sm:space-x-2 whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                      : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-300 hover:border-gray-300 dark:hover:border-slate-600'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="hidden sm:inline">{tab.label}</span>
                  <span className="sm:hidden">{tab.label.split(' ')[0]}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Tab Content - Scrollable */}
        <div className="flex-1 overflow-y-auto min-h-0 py-6">
          <div className="space-y-6">
            {renderTabContent()}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-4 border-t border-gray-200">
          <div className="flex items-center space-x-2">
            {!isEditing ? (
              <Button onClick={() => setIsEditing(true)} leftIcon={<User className="w-4 h-4" />}>
                Edit Profile
              </Button>
            ) : (
              <>
                <Button onClick={handleSave} isLoading={isLoading} leftIcon={<User className="w-4 h-4" />}>
                  Save Changes
                </Button>
                <Button variant="secondary" onClick={() => setIsEditing(false)}>
                  Cancel
                </Button>
              </>
            )}
          </div>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>

      {/* Modal for adding/editing items */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={`${editingItem ? 'Edit' : 'Add'} ${modalType.charAt(0).toUpperCase() + modalType.slice(1)}`}
        size="md"
      >
        <ItemForm
          type={modalType}
          item={editingItem}
          onSave={handleModalSave}
          onCancel={() => setIsModalOpen(false)}
        />
      </Modal>
    </Modal>
  );
};

// Item Form Component for adding/editing items
interface ItemFormProps {
  type: 'education' | 'professional' | 'emergency' | 'hobby';
  item: any;
  onSave: (item: any) => void;
  onCancel: () => void;
}

const ItemForm: React.FC<ItemFormProps> = ({ type, item, onSave, onCancel }) => {
  const [formData, setFormData] = useState(item || {});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  const renderEducationForm = () => (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Institution"
        value={formData.institution || ''}
        onChange={(e) => setFormData({ ...formData, institution: e.target.value })}
        required
      />
      <Input
        label="Degree"
        value={formData.degree || ''}
        onChange={(e) => setFormData({ ...formData, degree: e.target.value })}
        required
      />
      <Input
        label="Field of Study"
        value={formData.field || ''}
        onChange={(e) => setFormData({ ...formData, field: e.target.value })}
        required
      />
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Start Date"
          type="date"
          value={formData.startDate || ''}
          onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
          required
        />
        <Input
          label="End Date"
          type="date"
          value={formData.endDate || ''}
          onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
        />
      </div>
      <Input
        label="GPA"
        value={formData.gpa || ''}
        onChange={(e) => setFormData({ ...formData, gpa: e.target.value })}
      />
      <Input
        label="Honors"
        value={formData.honors || ''}
        onChange={(e) => setFormData({ ...formData, honors: e.target.value })}
      />
    </form>
  );

  const renderProfessionalForm = () => (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Company"
        value={formData.company || ''}
        onChange={(e) => setFormData({ ...formData, company: e.target.value })}
        required
      />
      <Input
        label="Position"
        value={formData.position || ''}
        onChange={(e) => setFormData({ ...formData, position: e.target.value })}
        required
      />
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Start Date"
          type="date"
          value={formData.startDate || ''}
          onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
          required
        />
        <Input
          label="End Date"
          type="date"
          value={formData.endDate || ''}
          onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
        />
      </div>
      <Input
        label="Description"
        value={formData.description || ''}
        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
        required
      />
    </form>
  );

  const renderEmergencyForm = () => (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Name"
        value={formData.name || ''}
        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
        required
      />
      <Input
        label="Relationship"
        value={formData.relationship || ''}
        onChange={(e) => setFormData({ ...formData, relationship: e.target.value })}
        required
      />
      <Input
        label="Phone"
        value={formData.phone || ''}
        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
        required
      />
      <Input
        label="Email"
        type="email"
        value={formData.email || ''}
        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
      />
      <Input
        label="Address"
        value={formData.address || ''}
        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
      />
    </form>
  );

  const renderHobbyForm = () => (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Hobby Name"
        value={formData.name || ''}
        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
        required
      />
      <Input
        label="Category"
        value={formData.category || ''}
        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
        required
      />
      <Input
        label="Description"
        value={formData.description || ''}
        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
        required
      />
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Skill Level</label>
        <select
          value={formData.skillLevel || 'Beginner'}
          onChange={(e) => setFormData({ ...formData, skillLevel: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
        >
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
          <option value="Expert">Expert</option>
        </select>
      </div>
    </form>
  );

  const renderForm = () => {
    switch (type) {
      case 'education':
        return renderEducationForm();
      case 'professional':
        return renderProfessionalForm();
      case 'emergency':
        return renderEmergencyForm();
      case 'hobby':
        return renderHobbyForm();
      default:
        return null;
    }
  };

  return (
    <div className="space-y-4">
      {renderForm()}
      <div className="flex justify-end space-x-3">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={handleSubmit}>
          {item ? 'Update' : 'Add'}
        </Button>
      </div>
    </div>
  );
};
