import React, { useState, useEffect } from 'react';
import { 
  User, 
  GraduationCap, 
  Briefcase, 
  Heart, 
  Phone, 
  Music, 
  Edit3, 
  Save, 
  X,
  Plus,
  Trash2
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import type { Employee } from '../../types';

interface Education {
  id: string;
  institution: string;
  degree: string;
  field: string;
  startDate: string;
  endDate: string;
  gpa?: string;
  honors?: string;
}

interface Professional {
  id: string;
  company: string;
  position: string;
  startDate: string;
  endDate: string;
  description: string;
  achievements: string[];
}


interface Emergency {
  id: string;
  name: string;
  relationship: string;
  phone: string;
  email: string;
  address: string;
  isPrimary: boolean;
}

interface Hobby {
  id: string;
  name: string;
  category: string;
  description: string;
  skillLevel: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
}

interface EmployeeProfileProps {
  employee: Employee;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (employeeId: string, data: any) => Promise<void>;
}

const tabs = [
  { id: 'overview', label: 'Overview', icon: User },
  { id: 'education', label: 'Education', icon: GraduationCap },
  { id: 'professional', label: 'Professional', icon: Briefcase },
  { id: 'personal', label: 'Personal', icon: Heart },
  { id: 'emergency', label: 'Emergency', icon: Phone },
  { id: 'hobbies', label: 'Hobbies', icon: Music },
];

export const EmployeeProfile: React.FC<EmployeeProfileProps> = ({
  employee,
  isOpen,
  onClose,
  onUpdate
}) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<any>({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'education' | 'professional' | 'emergency' | 'hobby'>('education');
  const [editingItem, setEditingItem] = useState<any>(null);

  // Initialize data from employee
  useEffect(() => {
    if (employee) {
      setEditData({
        education: employee.education || [],
        professional: employee.professional || [],
        personal: {
          dateOfBirth: employee.dateOfBirth || '',
          nationality: employee.nationality || '',
          maritalStatus: employee.maritalStatus || '',
          phone: employee.phone || '',
          address: employee.address || '',
          city: employee.city || '',
          state: employee.state || '',
          zipCode: employee.zipCode || '',
          country: employee.country || '',
          emergencyContact: {
            name: employee.emergencyContactName || '',
            relationship: employee.emergencyContactRelationship || '',
            phone: employee.emergencyContactPhone || '',
            email: employee.emergencyContactEmail || ''
          }
        },
        emergency: employee.emergencyContactName ? [{
          id: 'primary',
          name: employee.emergencyContactName,
          relationship: employee.emergencyContactRelationship || '',
          phone: employee.emergencyContactPhone || '',
          email: employee.emergencyContactEmail || '',
          address: employee.emergencyContactAddress || '',
          isPrimary: true
        }] : [], // Emergency contacts are handled via direct fields
        hobbies: employee.hobbies || [],
      });
    }
  }, [employee]);

  const handleSave = async () => {
    try {
      await onUpdate(employee.id, editData);
      setIsEditing(false);
    } catch (error) {
      console.error('Failed to update employee profile:', error);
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
    const updatedItems = editData[type].filter((item: any) => item.id !== itemId);
    setEditData({ ...editData, [type]: updatedItems });
    await onUpdate(employee.id, { ...editData, [type]: updatedItems });
  };

  const handleModalSave = (item: any) => {
    if (editingItem) {
      // Edit existing item
      const updatedItems = editData[modalType].map((existingItem: any) =>
        existingItem.id === editingItem.id ? { ...item, id: editingItem.id } : existingItem
      );
      setEditData({ ...editData, [modalType]: updatedItems });
    } else {
      // Add new item
      const newItem = { ...item, id: `temp-${Date.now()}` };
      setEditData({ ...editData, [modalType]: [...editData[modalType], newItem] });
    }
    setIsModalOpen(false);
  };

  const renderOverview = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Employee Overview</h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsEditing(!isEditing)}
        >
          {isEditing ? <X className="h-4 w-4" /> : <Edit3 className="h-4 w-4" />}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Full Name</label>
            <Input
              value={employee.name}
              disabled={!isEditing}
              onChange={(e) => setEditData({ ...editData, name: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <Input
              type="email"
              value={employee.email}
              disabled={!isEditing}
              onChange={(e) => setEditData({ ...editData, email: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Position</label>
            <Input
              value={employee.position}
              disabled={!isEditing}
              onChange={(e) => setEditData({ ...editData, position: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Department</label>
            <Input
              value={employee.department}
              disabled={!isEditing}
              onChange={(e) => setEditData({ ...editData, department: e.target.value })}
            />
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Hire Date</label>
            <Input
              type="date"
              value={employee.hireDate.split('T')[0]}
              disabled={!isEditing}
              onChange={(e) => setEditData({ ...editData, hireDate: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Salary</label>
            <Input
              type="number"
              value={employee.salary}
              disabled={!isEditing}
              onChange={(e) => setEditData({ ...editData, salary: parseFloat(e.target.value) })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Status</label>
            <Select
              value={employee.status}
              disabled={!isEditing}
              onChange={(e) => setEditData({ ...editData, status: e.target.value })}
              options={[
                { value: 'Active', label: 'Active' },
                { value: 'On Leave', label: 'On Leave' },
                { value: 'Terminated', label: 'Terminated' }
              ]}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Role</label>
            <Select
              value={employee.role}
              disabled={!isEditing}
              onChange={(e) => setEditData({ ...editData, role: e.target.value })}
              options={[
                { value: 'Employee', label: 'Employee' },
                { value: 'Manager', label: 'Manager' },
                { value: 'Admin', label: 'Admin' },
                { value: 'Accountant', label: 'Accountant' }
              ]}
            />
          </div>
        </div>
      </div>

      {isEditing && (
        <div className="flex justify-end space-x-3">
          <Button variant="secondary" onClick={() => setIsEditing(false)}>
            Cancel
          </Button>
          <Button 
            onClick={handleSave}
            leftIcon={<Save className="h-4 w-4" />}
          >
            Save Changes
          </Button>
        </div>
      )}
    </div>
  );

  const renderEducation = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Education History</h3>
        <Button 
          size="sm" 
          onClick={() => handleAddItem('education')}
          leftIcon={<Plus className="h-4 w-4" />}
        >
          Add Education
        </Button>
      </div>

      <div className="space-y-4">
        {editData.education?.map((edu: Education) => (
          <Card key={edu.id} className="p-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h4 className="font-medium text-gray-900 dark:text-gray-100">{edu.institution}</h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">{edu.degree} in {edu.field}</p>
                <p className="text-sm text-gray-500">
                  {edu.startDate} - {edu.endDate}
                  {edu.gpa && ` • GPA: ${edu.gpa}`}
                </p>
                {edu.honors && (
                  <p className="text-sm text-blue-600 mt-1">🏆 {edu.honors}</p>
                )}
              </div>
              <div className="flex space-x-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleEditItem('education', edu)}
                >
                  <Edit3 className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDeleteItem('education', edu.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );

  const renderProfessional = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Professional Experience</h3>
        <Button 
          size="sm" 
          onClick={() => handleAddItem('professional')}
          leftIcon={<Plus className="h-4 w-4" />}
        >
          Add Experience
        </Button>
      </div>

      <div className="space-y-4">
        {editData.professional?.map((exp: Professional) => (
          <Card key={exp.id} className="p-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h4 className="font-medium text-gray-900 dark:text-gray-100">{exp.position}</h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">{exp.company}</p>
                <p className="text-sm text-gray-500">{exp.startDate} - {exp.endDate}</p>
                <p className="text-sm text-gray-700 mt-2">{exp.description}</p>
                {exp.achievements.length > 0 && (
                  <div className="mt-2">
                    <p className="text-sm font-medium text-gray-700">Key Achievements:</p>
                    <ul className="text-sm text-gray-600 mt-1 space-y-1">
                      {exp.achievements.map((achievement, index) => (
                        <li key={index}>• {achievement}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              <div className="flex space-x-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleEditItem('professional', exp)}
                >
                  <Edit3 className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDeleteItem('professional', exp.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );

  const renderPersonal = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Personal Information</h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsEditing(!isEditing)}
        >
          {isEditing ? <X className="h-4 w-4" /> : <Edit3 className="h-4 w-4" />}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Date of Birth</label>
            {isEditing ? (
              <Input
                type="date"
                value={editData.personal?.dateOfBirth || ''}
                onChange={(e) => setEditData({
                  ...editData,
                  personal: { ...editData.personal, dateOfBirth: e.target.value }
                })}
              />
            ) : (
              <p className="text-gray-900 dark:text-gray-100">{employee.dateOfBirth ? new Date(employee.dateOfBirth).toLocaleDateString() : 'Not provided'}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Nationality</label>
            {isEditing ? (
              <Input
                value={editData.personal?.nationality || ''}
                onChange={(e) => setEditData({
                  ...editData,
                  personal: { ...editData.personal, nationality: e.target.value }
                })}
              />
            ) : (
              <p className="text-gray-900 dark:text-gray-100">{employee.nationality || 'Not provided'}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Marital Status</label>
            {isEditing ? (
              <Select
                value={editData.personal?.maritalStatus || ''}
                onChange={(e) => setEditData({
                  ...editData,
                  personal: { ...editData.personal, maritalStatus: e.target.value }
                })}
                options={[
                  { value: '', label: 'Select Status' },
                  { value: 'Single', label: 'Single' },
                  { value: 'Married', label: 'Married' },
                  { value: 'Divorced', label: 'Divorced' },
                  { value: 'Widowed', label: 'Widowed' }
                ]}
              />
            ) : (
              <p className="text-gray-900 dark:text-gray-100">{employee.maritalStatus || 'Not provided'}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Phone</label>
            {isEditing ? (
              <Input
                type="tel"
                value={editData.personal?.phone || ''}
                onChange={(e) => setEditData({
                  ...editData,
                  personal: { ...editData.personal, phone: e.target.value }
                })}
              />
            ) : (
              <p className="text-gray-900 dark:text-gray-100">{employee.phone || 'Not provided'}</p>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Address</label>
            {isEditing ? (
              <Input
                value={editData.personal?.address || ''}
                onChange={(e) => setEditData({
                  ...editData,
                  personal: { ...editData.personal, address: e.target.value }
                })}
              />
            ) : (
              <p className="text-gray-900 dark:text-gray-100">{employee.address || 'Not provided'}</p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">City</label>
              {isEditing ? (
                <Input
                  value={editData.personal?.city || ''}
                  onChange={(e) => setEditData({
                    ...editData,
                    personal: { ...editData.personal, city: e.target.value }
                  })}
                />
              ) : (
                <p className="text-gray-900 dark:text-gray-100">{employee.city || 'Not provided'}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">State</label>
              {isEditing ? (
                <Input
                  value={editData.personal?.state || ''}
                  onChange={(e) => setEditData({
                    ...editData,
                    personal: { ...editData.personal, state: e.target.value }
                  })}
                />
              ) : (
                <p className="text-gray-900 dark:text-gray-100">{employee.state || 'Not provided'}</p>
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">ZIP Code</label>
              {isEditing ? (
                <Input
                  value={editData.personal?.zipCode || ''}
                  onChange={(e) => setEditData({
                    ...editData,
                    personal: { ...editData.personal, zipCode: e.target.value }
                  })}
                />
              ) : (
                <p className="text-gray-900 dark:text-gray-100">{employee.zipCode || 'Not provided'}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Country</label>
              {isEditing ? (
                <Input
                  value={editData.personal?.country || ''}
                  onChange={(e) => setEditData({
                    ...editData,
                    personal: { ...editData.personal, country: e.target.value }
                  })}
                />
              ) : (
                <p className="text-gray-900 dark:text-gray-100">{employee.country || 'Not provided'}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {isEditing && (
        <div className="flex justify-end space-x-3">
          <Button variant="secondary" onClick={() => setIsEditing(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave}>
            Save Changes
          </Button>
        </div>
      )}
    </div>
  );

  const renderEmergency = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Emergency Contacts</h3>
        <Button 
          size="sm" 
          onClick={() => handleAddItem('emergency')}
          leftIcon={<Plus className="h-4 w-4" />}
        >
          Add Contact
        </Button>
      </div>

      <div className="space-y-4">
        {editData.emergency?.map((contact: Emergency) => (
          <Card key={contact.id} className="p-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-2">
                  <h4 className="font-medium text-gray-900 dark:text-gray-100">{contact.name}</h4>
                  {contact.isPrimary && (
                    <Badge variant="success">Primary</Badge>
                  )}
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400">{contact.relationship}</p>
                <p className="text-sm text-gray-500">{contact.phone}</p>
                <p className="text-sm text-gray-500">{contact.email}</p>
                <p className="text-sm text-gray-500">{contact.address}</p>
              </div>
              <div className="flex space-x-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleEditItem('emergency', contact)}
                >
                  <Edit3 className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDeleteItem('emergency', contact.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );

  const renderHobbies = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Hobbies & Interests</h3>
        <Button 
          size="sm" 
          onClick={() => handleAddItem('hobby')}
          leftIcon={<Plus className="h-4 w-4" />}
        >
          Add Hobby
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {editData.hobbies?.map((hobby: Hobby) => (
          <Card key={hobby.id} className="p-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-2">
                  <h4 className="font-medium text-gray-900 dark:text-gray-100">{hobby.name}</h4>
                  <Badge variant="secondary">{hobby.category}</Badge>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{hobby.description}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                  Skill Level: <span className="font-medium">{hobby.skillLevel}</span>
                </p>
              </div>
              <div className="flex space-x-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleEditItem('hobby', hobby)}
                >
                  <Edit3 className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDeleteItem('hobbies', hobby.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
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
    <Modal isOpen={isOpen} onClose={onClose} title={`${employee.name} - Employee Profile`} size="xl">
      <div className="space-y-6">
        {/* Tab Navigation */}
        <div className="border-b border-gray-200 dark:border-slate-700">
          <nav className="-mb-px flex space-x-8">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                      : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-slate-600'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="min-h-[400px]">
          {renderTabContent()}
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
  item?: any;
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
        label="GPA (Optional)"
        value={formData.gpa || ''}
        onChange={(e) => setFormData({ ...formData, gpa: e.target.value })}
      />
      <Input
        label="Honors/Awards (Optional)"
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
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Description
        </label>
        <textarea
          rows={3}
          className="block w-full rounded-lg border border-gray-300 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          value={formData.description || ''}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          required
        />
      </div>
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
        type="tel"
        value={formData.phone || ''}
        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
        required
      />
      <Input
        label="Email"
        type="email"
        value={formData.email || ''}
        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
        required
      />
      <Input
        label="Address"
        value={formData.address || ''}
        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
        required
      />
      <div className="flex items-center">
        <input
          type="checkbox"
          id="isPrimary"
          checked={formData.isPrimary || false}
          onChange={(e) => setFormData({ ...formData, isPrimary: e.target.checked })}
          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 dark:border-slate-600 rounded bg-white dark:bg-slate-800"
        />
        <label htmlFor="isPrimary" className="ml-2 block text-sm text-gray-900 dark:text-gray-100">
          Primary emergency contact
        </label>
      </div>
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
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
          Description
        </label>
        <textarea
          rows={3}
          className="block w-full rounded-lg border border-gray-300 dark:border-slate-700 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
          value={formData.description || ''}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          required
        />
      </div>
      <Select
        label="Skill Level"
        value={formData.skillLevel || ''}
        onChange={(e) => setFormData({ ...formData, skillLevel: e.target.value })}
        required
        options={[
          { value: '', label: 'Select Skill Level' },
          { value: 'Beginner', label: 'Beginner' },
          { value: 'Intermediate', label: 'Intermediate' },
          { value: 'Advanced', label: 'Advanced' },
          { value: 'Expert', label: 'Expert' }
        ]}
      />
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
    <div className="space-y-6">
      {renderForm()}
      <div className="flex justify-end space-x-3">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button 
          onClick={handleSubmit}
          leftIcon={<Save className="h-4 w-4" />}
        >
          {item ? 'Update' : 'Add'}
        </Button>
      </div>
    </div>
  );
};
