import React, { useEffect, useState } from 'react';
import { useForm, type SubmitHandler, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { User, Mail, Phone, MapPin, Calendar, Upload } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Modal } from '../ui/Modal';
import { useEmployees } from '../../hooks/useEmployees';
import type { Employee } from '../../types';
import { useAuth } from '../../hooks/useAuth';
import { recordAuditEvent } from '../../utils/audit';
// import { api } from '../../lib/api';
import { config } from '../../lib/config';
import { ConfirmDialog } from '../ui/ConfirmDialog';

const employeeSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Enter a valid email'),
  role: z.enum(['SuperAdmin', 'Admin', 'FinanceManager', 'HRManager', 'ProjectManager', 'Accountant', 'Manager', 'Employee', 'Viewer', 'Auditor']),
  department: z.string().min(1, 'Department is required'),
  position: z.string().min(1, 'Position is required'),
  managerId: z.string().optional(),
  salary: z.coerce.number().min(0, 'Salary must be positive'),
  hireDate: z.string().min(1, 'Hire date is required'),
  phone: z.string().optional(),
  address: z.string().optional(),
  
  // Emergency Contact
  emergencyContactName: z.string().optional(),
  emergencyContactPhone: z.string().optional(),
  emergencyContactRelationship: z.string().optional(),
  emergencyContactEmail: z.string().email('Enter a valid email').optional().or(z.literal('')),
  emergencyContactAddress: z.string().optional(),
  
  // Benefits
  healthInsurance: z.boolean().default(false),
  retirement401k: z.boolean().default(false),
  paidTimeOff: z.coerce.number().min(0, 'Paid time off must be non-negative').default(0),
  
  // Personal Information
  dateOfBirth: z.string().optional().refine((date) => {
    if (!date) return true; // Optional field
    const birthDate = new Date(date);
    const today = new Date();
    const age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      return age - 1 >= 18;
    }
    return age >= 18;
  }, 'Employee must be at least 18 years old'),
  nationality: z.string().optional(),
  maritalStatus: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zipCode: z.string().optional(),
  country: z.string().optional(),
  
  // Professional & Educational Information
  education: z.array(z.object({
    institution: z.string().min(1, 'Institution is required'),
    degree: z.string().min(1, 'Degree is required'),
    field: z.string().min(1, 'Field of study is required'),
    startDate: z.string().min(1, 'Start date is required'),
    endDate: z.string().optional(),
    gpa: z.string().optional(),
    honors: z.string().optional(),
    description: z.string().optional(),
  })).optional(),
  
  professional: z.array(z.object({
    company: z.string().min(1, 'Company name is required'),
    position: z.string().min(1, 'Position is required'),
    startDate: z.string().min(1, 'Start date is required'),
    endDate: z.string().optional(),
    description: z.string().min(1, 'Description is required'),
    achievements: z.array(z.string()).min(1, 'At least one achievement is required'),
    skills: z.array(z.string()).min(1, 'At least one skill is required'),
  })).optional(),
  
  hobbies: z.array(z.object({
    name: z.string().min(1, 'Hobby name is required'),
    category: z.string().min(1, 'Category is required'),
    description: z.string().optional(),
    skillLevel: z.enum(['Beginner', 'Intermediate', 'Advanced', 'Expert']),
  })).optional(),
});

type EmployeeFormData = z.infer<typeof employeeSchema>;

interface EmployeeFormProps {
  isOpen: boolean;
  onClose: () => void;
  employee?: Employee;
  employees?: Employee[];
}

export const EmployeeForm: React.FC<EmployeeFormProps> = ({
  isOpen,
  onClose,
  employee,
  employees = []
}) => {
  const { addEmployee, updateEmployee } = useEmployees();
  const { user } = useAuth();
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
    reset,
    getValues,
    setValue,
    watch
  } = useForm<EmployeeFormData>({
    resolver: zodResolver(employeeSchema) as unknown as Resolver<EmployeeFormData>,
    mode: 'onChange',
    defaultValues: employee ? {
      name: employee.name,
      email: employee.email,
      role: employee.role,
      department: employee.department,
      position: employee.position,
      salary: employee.salary,
      hireDate: employee.hireDate,
      phone: employee.phone || '',
      address: employee.address || '',
      // Emergency Contact
      emergencyContactName: employee.emergencyContactName || '',
      emergencyContactPhone: employee.emergencyContactPhone || '',
      emergencyContactRelationship: employee.emergencyContactRelationship || '',
      emergencyContactEmail: employee.emergencyContactEmail || '',
      emergencyContactAddress: employee.emergencyContactAddress || '',
      // Benefits
      healthInsurance: employee.healthInsurance || false,
      retirement401k: employee.retirement401k || false,
      paidTimeOff: employee.paidTimeOff || 0,
      // Personal Information
      dateOfBirth: employee.dateOfBirth || '',
      nationality: employee.nationality || '',
      maritalStatus: employee.maritalStatus || '',
      city: employee.city || '',
      state: employee.state || '',
      zipCode: employee.zipCode || '',
              country: employee.country || '',
        // Professional & Educational Information
        education: employee.education || [],
        professional: employee.professional || [],
        hobbies: employee.hobbies || [],

        // Manager hierarchy
        managerId: employee.managerId || '',
        manager: employee.manager || undefined,
      } : {
      name: '',
      email: '',
      role: 'Employee',
      department: '',
      position: '',
      salary: 0,
      hireDate: new Date().toISOString().split('T')[0],
      phone: '',
      address: '',
      // Emergency Contact
      emergencyContactName: '',
      emergencyContactPhone: '',
      emergencyContactRelationship: '',
      emergencyContactEmail: '',
      emergencyContactAddress: '',
      // Benefits
      healthInsurance: false,
      retirement401k: false,
      paidTimeOff: 0,
      // Personal Information
      dateOfBirth: '',
      nationality: '',
      maritalStatus: '',
      city: '',
      state: '',
      zipCode: '',
              country: '',
        // Professional & Educational Information
        education: [],
        professional: [],
        hobbies: [],
      }
  });

  // Reinitialize when switching records
  useEffect(() => {
    if (employee) {
      reset({
        name: employee.name,
        email: employee.email,
        role: employee.role,
        department: employee.department,
        position: employee.position,
        salary: employee.salary,
        hireDate: employee.hireDate,
        phone: employee.phone || '',
        address: employee.address || '',
        // Emergency Contact
        emergencyContactName: employee.emergencyContactName || '',
        emergencyContactPhone: employee.emergencyContactPhone || '',
        emergencyContactRelationship: employee.emergencyContactRelationship || '',
        emergencyContactEmail: employee.emergencyContactEmail || '',
        emergencyContactAddress: employee.emergencyContactAddress || '',
        // Benefits
        healthInsurance: employee.healthInsurance || false,
        retirement401k: employee.retirement401k || false,
        paidTimeOff: employee.paidTimeOff || 0,
        // Personal Information
        dateOfBirth: employee.dateOfBirth || '',
        nationality: employee.nationality || '',
        maritalStatus: employee.maritalStatus || '',
        city: employee.city || '',
        state: employee.state || '',
        zipCode: employee.zipCode || '',
        country: employee.country || '',
        // Professional & Educational Information
        education: employee.education || [],
        professional: employee.professional || [],
        hobbies: employee.hobbies || [],
      });
    }
  }, [employee, reset]);

  const draftKey = user ? `renbooks:draft:employee:${user.id}` : 'renbooks:draft:employee';

  useEffect(() => {
    if (!employee) {
      try {
        const raw = localStorage.getItem(draftKey);
        if (raw) {
          const draft = JSON.parse(raw);
          reset({ ...draft });
        }
      } catch {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [employee, draftKey]);

  const onSubmit: SubmitHandler<EmployeeFormData> = (data) => {
    const employeeData = {
      ...data,
      status: 'Active' as const,
      companyId: user?.companyId || '',
      // Convert form data to proper types
      education: data.education?.map(edu => ({
        ...edu,
        id: '',
        employeeId: '',
        companyId: user?.companyId || '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      })),
      professional: data.professional?.map(prof => ({
        ...prof,
        id: '',
        employeeId: '',
        companyId: user?.companyId || '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      })),
      hobbies: data.hobbies?.map(hobby => ({
        ...hobby,
        id: '',
        employeeId: '',
        companyId: user?.companyId || '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }))
    };

    if (employee) {
      updateEmployee(employee.id, employeeData as any);
      if (user) {
        recordAuditEvent({
          actorId: user.id,
          actorName: user.name,
          action: 'employee:updated',
          entityType: 'employee',
          entityId: employee.id,
          details: { email: data.email, role: data.role }
        });
      }
    } else {
      addEmployee(employeeData as any);
      if (user) {
        recordAuditEvent({
          actorId: user.id,
          actorName: user.name,
          action: 'employee:created',
          entityType: 'employee',
          details: { email: data.email, role: data.role }
        });
      }
    }

    reset();
    try { localStorage.removeItem(draftKey); } catch {}
    onClose();
  };

  const handleAttemptClose = () => {
    if (isDirty) {
      setShowConfirmDialog(true);
      return;
    }
    onClose();
  };

  const handleConfirmDiscard = () => {
    setShowConfirmDialog(false);
    onClose();
  };
  
  const handleResumeUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    try {
      const file = event.target.files?.[0];
      if (!file) return;
      const allowed = ['application/pdf','image/png','image/jpeg'];
      if (!allowed.includes(file.type)) {
        alert('Please upload a PDF, PNG, or JPG resume.');
        return;
      }
      const form = new FormData();
      form.append('file', file);
      // Token is handled via httpOnly cookie
      const res = await fetch(`${config.apiBaseUrl}/employees/resume/parse`, {
        method: 'POST',
        headers: { 'X-CSRF-Token': localStorage.getItem('renbooks_csrf') || '' },
        body: form,
        credentials: 'include' as any,
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      if (data?.fields) {
        const f = data.fields;
        if (f.name) reset({ ...getValues(), name: f.name });
        if (f.email) reset({ ...getValues(), email: f.email });
        if (f.phone) reset({ ...getValues(), phone: f.phone });
        alert('Resume parsed. Please review and confirm details.');
      }
    } catch (e) {
      console.error('Resume parse failed', e);
      alert('Failed to parse resume. You can still fill the form manually.');
    }
  };

  // Helper functions for managing dynamic arrays
  const addEducation = () => {
    const currentEducation = watch('education') || [];
    setValue('education', [
      ...currentEducation,
      {
        institution: '',
        degree: '',
        field: '',
        startDate: '',
        endDate: '',
        gpa: '',
        honors: '',
        description: ''
      }
    ]);
  };

  const removeEducation = (index: number) => {
    const currentEducation = watch('education') || [];
    setValue('education', currentEducation.filter((_, i) => i !== index));
  };

  const addProfessional = () => {
    const currentProfessional = watch('professional') || [];
    setValue('professional', [
      ...currentProfessional,
      {
        company: '',
        position: '',
        startDate: '',
        endDate: '',
        description: '',
        achievements: [''],
        skills: ['']
      }
    ]);
  };

  const removeProfessional = (index: number) => {
    const currentProfessional = watch('professional') || [];
    setValue('professional', currentProfessional.filter((_, i) => i !== index));
  };

  const addHobby = () => {
    const currentHobbies = watch('hobbies') || [];
    setValue('hobbies', [
      ...currentHobbies,
      {
        name: '',
        category: '',
        description: '',
        skillLevel: 'Beginner' as const
      }
    ]);
  };

  const removeHobby = (index: number) => {
    const currentHobbies = watch('hobbies') || [];
    setValue('hobbies', currentHobbies.filter((_, i) => i !== index));
  };

  const roleOptions = [
    { value: 'Employee', label: 'Employee' },
    { value: 'Manager', label: 'Manager' },
    { value: 'Accountant', label: 'Accountant' },
    { value: 'Admin', label: 'Admin' },
    { value: 'SuperAdmin', label: 'Super Admin' },
    { value: 'FinanceManager', label: 'Finance Manager' },
    { value: 'HRManager', label: 'HR Manager' },
    { value: 'ProjectManager', label: 'Project Manager' },
    { value: 'Viewer', label: 'Viewer' },
    { value: 'Auditor', label: 'Auditor' },
  ];

  const departmentOptions = [
    { value: 'Engineering', label: 'Engineering' },
    { value: 'Marketing', label: 'Marketing' },
    { value: 'Sales', label: 'Sales' },
    { value: 'Finance', label: 'Finance' },
    { value: 'HR', label: 'Human Resources' },
    { value: 'Operations', label: 'Operations' },
    { value: 'Management', label: 'Management' },
  ];

  // Get potential managers (employees with manager or admin roles, excluding current employee)
  const managerOptions = [
    { value: '', label: 'Select Manager (Optional)' },
    ...employees
      .filter((emp: any) => emp.role && ['Manager', 'Admin', 'SuperAdmin', 'ProjectManager', 'FinanceManager', 'HRManager'].includes(emp.role) && emp.id !== employee?.id)
      .map((emp: any) => ({ value: emp.id, label: `${emp.name} (${emp.position})` }))
  ];

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={handleAttemptClose} 
      title={employee ? 'Edit Employee' : 'Add New Employee'}
      size="lg"
    >
      <form onSubmit={handleSubmit(onSubmit as any)} className="space-y-4 sm:space-y-6 max-h-[70vh] overflow-y-auto pr-2 mobile-scroll">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
          <Input
            label="Full Name"
            icon={<User />}
            required
            {...register('name')}
            error={errors.name?.message}
          />

          <Input
            label="Email Address"
            type="email"
            icon={<Mail />}
            required
            {...register('email')}
            error={errors.email?.message}
          />

          <Select
            label="Role"
            options={roleOptions}
            required
            {...register('role')}
            error={errors.role?.message}
          />

          <Select
            label="Department"
            options={departmentOptions}
            required
            {...register('department')}
            error={errors.department?.message}
          />

          <Select
            label="Manager (Optional)"
            options={managerOptions}
            {...register('managerId')}
            error={errors.managerId?.message}
          />

          <Input
            label="Position"
            placeholder="e.g., Senior Software Engineer"
            required
            {...register('position')}
            error={errors.position?.message}
          />

          <Input
            label="Annual Salary"
            type="number"
            step="1000"
            placeholder="75000"
            required
            {...register('salary', { valueAsNumber: true })}
            error={errors.salary?.message}
          />

          <Input
            label="Hire Date"
            type="date"
            icon={<Calendar />}
            required
            {...register('hireDate')}
            error={errors.hireDate?.message}
          />

          <Input
            label="Phone Number (Optional)"
            type="tel"
            icon={<Phone />}
            placeholder="+1 (555) 123-4567"
            {...register('phone')}
            error={errors.phone?.message}
          />
        </div>

        <Input
          label="Address (Optional)"
          icon={<MapPin />}
          placeholder="123 Main St, City, State 12345"
          {...register('address')}
          error={errors.address?.message}
        />

        {/* Emergency Contact Information */}
        <div className="border-t border-gray-200 dark:border-slate-700 pt-4">
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">Emergency Contact</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Contact Name"
              placeholder="Emergency contact name"
              {...register('emergencyContactName')}
              error={errors.emergencyContactName?.message}
            />
            <Input
              label="Phone Number"
              type="tel"
              placeholder="+1 (555) 123-4567"
              {...register('emergencyContactPhone')}
              error={errors.emergencyContactPhone?.message}
            />
            <Input
              label="Relationship"
              placeholder="e.g., Spouse, Parent, Sibling"
              {...register('emergencyContactRelationship')}
              error={errors.emergencyContactRelationship?.message}
            />
            <Input
              label="Email (Optional)"
              type="email"
              placeholder="contact@email.com"
              {...register('emergencyContactEmail')}
              error={errors.emergencyContactEmail?.message}
            />
            <Input
              label="Address"
              placeholder="Emergency contact address"
              {...register('emergencyContactAddress')}
              error={errors.emergencyContactAddress?.message}
            />
          </div>
        </div>

        {/* Benefits Information */}
        <div className="border-t border-gray-200 dark:border-slate-700 pt-4">
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">Benefits</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="healthInsurance"
                {...register('healthInsurance')}
                className="h-4 w-4 text-blue-600 dark:text-blue-400 focus:ring-blue-500 [data-theme='RedAIssa']:text-[#E50914] [data-theme='RedAIssa']:dark:text-[#E50914] [data-theme='RedAIssa']:focus:ring-[#E50914] border-gray-300 dark:border-slate-600 rounded"
              />
              <label htmlFor="healthInsurance" className="text-sm font-medium text-gray-700 dark:text-gray-200">
                Health Insurance
              </label>
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="retirement401k"
                {...register('retirement401k')}
                className="h-4 w-4 text-blue-600 dark:text-blue-400 focus:ring-blue-500 [data-theme='RedAIssa']:text-[#E50914] [data-theme='RedAIssa']:dark:text-[#E50914] [data-theme='RedAIssa']:focus:ring-[#E50914] border-gray-300 dark:border-slate-600 rounded"
              />
              <label htmlFor="retirement401k" className="text-sm font-medium text-gray-700 dark:text-gray-200">
                401(k) Retirement
              </label>
            </div>
            <Input
              label="Paid Time Off (Days)"
              type="number"
              min="0"
              placeholder="20"
              {...register('paidTimeOff')}
              error={errors.paidTimeOff?.message}
            />
          </div>
        </div>

        {/* Personal Information */}
        <div className="border-t border-gray-200 dark:border-slate-700 pt-4">
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">Personal Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Date of Birth"
              type="date"
              {...register('dateOfBirth')}
              error={errors.dateOfBirth?.message}
            />
            <Input
              label="Nationality"
              placeholder="e.g., US, Canadian, British"
              {...register('nationality')}
              error={errors.nationality?.message}
            />
            <Select
              label="Marital Status"
              options={[
                { value: '', label: 'Select status' },
                { value: 'Single', label: 'Single' },
                { value: 'Married', label: 'Married' },
                { value: 'Divorced', label: 'Divorced' },
                { value: 'Widowed', label: 'Widowed' },
                { value: 'Other', label: 'Other' },
              ]}
              {...register('maritalStatus')}
              error={errors.maritalStatus?.message}
            />
            <Input
              label="City"
              placeholder="City"
              {...register('city')}
              error={errors.city?.message}
            />
            <Input
              label="State/Province"
              placeholder="State or Province"
              {...register('state')}
              error={errors.state?.message}
            />
            <Input
              label="ZIP/Postal Code"
              placeholder="ZIP or Postal Code"
              {...register('zipCode')}
              error={errors.zipCode?.message}
            />
            <Input
              label="Country"
              placeholder="Country"
              {...register('country')}
              error={errors.country?.message}
            />
          </div>
        </div>

        {/* Professional & Educational Information */}
        <div className="border-t border-gray-200 dark:border-slate-700 pt-4">
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">Education & Professional Background</h3>
          
          {/* Education Section */}
          <div className="mb-6">
            <h4 className="text-md font-medium text-gray-800 dark:text-gray-200 mb-3">Education</h4>
            {watch('education')?.map((_, index) => (
              <div key={index} className="border border-gray-200 dark:border-slate-600 rounded-lg p-4 mb-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Institution"
                    placeholder="University name"
                    {...register(`education.${index}.institution`)}
                    error={errors.education?.[index]?.institution?.message}
                  />
                  <Input
                    label="Degree"
                    placeholder="e.g., Bachelor of Science"
                    {...register(`education.${index}.degree`)}
                    error={errors.education?.[index]?.degree?.message}
                  />
                  <Input
                    label="Field of Study"
                    placeholder="e.g., Computer Science"
                    {...register(`education.${index}.field`)}
                    error={errors.education?.[index]?.field?.message}
                  />
                  <Input
                    label="GPA (Optional)"
                    placeholder="e.g., 3.8"
                    {...register(`education.${index}.gpa`)}
                    error={errors.education?.[index]?.gpa?.message}
                  />
                  <Input
                    label="Start Date"
                    type="date"
                    {...register(`education.${index}.startDate`)}
                    error={errors.education?.[index]?.startDate?.message}
                  />
                  <Input
                    label="End Date (Optional)"
                    type="date"
                    {...register(`education.${index}.endDate`)}
                    error={errors.education?.[index]?.endDate?.message}
                  />
                  <Input
                    label="Honors (Optional)"
                    placeholder="e.g., Magna Cum Laude"
                    {...register(`education.${index}.honors`)}
                    error={errors.education?.[index]?.honors?.message}
                  />
                </div>
                <Input
                  label="Description (Optional)"
                  placeholder="Brief description of your studies"
                  {...register(`education.${index}.description`)}
                  error={errors.education?.[index]?.description?.message}
                />
                <button
                  type="button"
                  onClick={() => removeEducation(index)}
                  className="mt-2 text-red-600 hover:text-red-800 text-sm font-medium"
                >
                  Remove Education
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={addEducation}
              className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 [data-theme='RedAIssa']:text-[#E50914] [data-theme='RedAIssa']:dark:text-[#E50914] [data-theme='RedAIssa']:hover:text-[rgba(229,9,20,0.8)] [data-theme='RedAIssa']:dark:hover:text-[rgba(229,9,20,0.8)] text-sm font-medium"
            >
              + Add Education
            </button>
          </div>

          {/* Professional Experience Section */}
          <div className="mb-6">
            <h4 className="text-md font-medium text-gray-800 dark:text-gray-200 mb-3">Professional Experience</h4>
            {watch('professional')?.map((_, index) => (
              <div key={index} className="border border-gray-200 dark:border-slate-600 rounded-lg p-4 mb-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Company"
                    placeholder="Company name"
                    {...register(`professional.${index}.company`)}
                    error={errors.professional?.[index]?.company?.message}
                  />
                  <Input
                    label="Position"
                    placeholder="Job title"
                    {...register(`professional.${index}.position`)}
                    error={errors.professional?.[index]?.position?.message}
                  />
                  <Input
                    label="Start Date"
                    type="date"
                    {...register(`professional.${index}.startDate`)}
                    error={errors.professional?.[index]?.startDate?.message}
                  />
                  <Input
                    label="End Date (Optional)"
                    type="date"
                    {...register(`professional.${index}.endDate`)}
                    error={errors.professional?.[index]?.endDate?.message}
                  />
                </div>
                <Input
                  label="Description"
                  placeholder="Describe your role and responsibilities"
                  {...register(`professional.${index}.description`)}
                  error={errors.professional?.[index]?.description?.message}
                />
                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                    Achievements (one per line)
                  </label>
                  <textarea
                    {...register(`professional.${index}.achievements`)}
                    placeholder="• Led development of customer portal&#10;• Improved performance by 40%&#10;• Mentored junior developers"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-slate-700 dark:text-white"
                    rows={3}
                  />
                </div>
                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                    Skills (comma-separated)
                  </label>
                  <input
                    {...register(`professional.${index}.skills`)}
                    placeholder="React, Node.js, TypeScript, PostgreSQL"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-slate-700 dark:text-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => removeProfessional(index)}
                  className="mt-2 text-red-600 hover:text-red-800 text-sm font-medium"
                >
                  Remove Experience
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={addProfessional}
              className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 [data-theme='RedAIssa']:text-[#E50914] [data-theme='RedAIssa']:dark:text-[#E50914] [data-theme='RedAIssa']:hover:text-[rgba(229,9,20,0.8)] [data-theme='RedAIssa']:dark:hover:text-[rgba(229,9,20,0.8)] text-sm font-medium"
            >
              + Add Professional Experience
            </button>
          </div>

          {/* Hobbies Section */}
          <div className="mb-6">
            <h4 className="text-md font-medium text-gray-800 dark:text-gray-200 mb-3">Hobbies & Interests</h4>
            {watch('hobbies')?.map((_, index) => (
              <div key={index} className="border border-gray-200 dark:border-slate-600 rounded-lg p-4 mb-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Hobby Name"
                    placeholder="e.g., Photography"
                    {...register(`hobbies.${index}.name`)}
                    error={errors.hobbies?.[index]?.name?.message}
                  />
                  <Input
                    label="Category"
                    placeholder="e.g., Arts & Creative"
                    {...register(`hobbies.${index}.category`)}
                    error={errors.hobbies?.[index]?.category?.message}
                  />
                  <Select
                    label="Skill Level"
                    options={[
                      { value: 'Beginner', label: 'Beginner' },
                      { value: 'Intermediate', label: 'Intermediate' },
                      { value: 'Advanced', label: 'Advanced' },
                      { value: 'Expert', label: 'Expert' },
                    ]}
                    {...register(`hobbies.${index}.skillLevel`)}
                    error={errors.hobbies?.[index]?.skillLevel?.message}
                  />
                </div>
                <Input
                  label="Description (Optional)"
                  placeholder="Brief description of your hobby"
                  {...register(`hobbies.${index}.description`)}
                  error={errors.hobbies?.[index]?.description?.message}
                />
                <button
                  type="button"
                  onClick={() => removeHobby(index)}
                  className="mt-2 text-red-600 hover:text-red-800 text-sm font-medium"
                >
                  Remove Hobby
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={addHobby}
              className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 [data-theme='RedAIssa']:text-[#E50914] [data-theme='RedAIssa']:dark:text-[#E50914] [data-theme='RedAIssa']:hover:text-[rgba(229,9,20,0.8)] [data-theme='RedAIssa']:dark:hover:text-[rgba(229,9,20,0.8)] text-sm font-medium"
            >
              + Add Hobby
            </button>
          </div>
        </div>

        {/* Resume Upload for auto-fill */}
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-gray-400 transition-colors">
          <Upload className="mx-auto h-8 w-8 text-gray-400" />
          <div className="mt-2">
            <label htmlFor="resume" className="cursor-pointer">
              <span className="mt-1 block text-sm font-medium text-gray-900 dark:text-gray-100">
                Upload Resume (Optional) — Auto-fill supported
              </span>
              <input
                id="resume"
                type="file"
                accept="application/pdf,image/png,image/jpeg"
                onChange={handleResumeUpload}
                className="hidden"
              />
            </label>
            <p className="text-xs text-gray-500">PDF, PNG, JPG up to 10MB</p>
          </div>
        </div>

        <div className="flex justify-end space-x-4 pt-4">
          <Button type="button" variant="secondary" onClick={handleAttemptClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {employee ? 'Update Employee' : 'Add Employee'}
          </Button>
        </div>
      </form>

      <ConfirmDialog
        open={showConfirmDialog}
        title="Discard Changes"
        description="You have unsaved changes. Are you sure you want to discard them?"
        confirmText="Discard"
        cancelText="Cancel"
        variant="danger"
        onConfirm={handleConfirmDiscard}
        onCancel={() => setShowConfirmDialog(false)}
      />
    </Modal>
  );
};