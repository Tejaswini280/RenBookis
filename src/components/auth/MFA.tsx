import React, { useState, useEffect } from 'react';
import { Shield, QrCode, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { api } from '../../lib/api';

interface MFAProps {
  isEnabled: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const MFA: React.FC<MFAProps> = ({ isEnabled, onClose, onSuccess }) => {
  const [step, setStep] = useState<'setup' | 'verify' | 'disable' | 'verify-disable'>('setup');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [qrCode, setQrCode] = useState('');
  const [secret, setSecret] = useState('');
  const [code, setCode] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);

  useEffect(() => {
    if (!isEnabled) {
      setStep('setup');
    } else {
      setStep('disable');
    }
  }, [isEnabled]);

  const setupMFA = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.post('/auth/mfa/setup');
      setQrCode(response.qrCodeUrl);
      setSecret(response.secret);
      setStep('verify');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to setup MFA');
    } finally {
      setLoading(false);
    }
  };

  const verifyMFA = async () => {
    if (!code || code.length !== 6) {
      setError('Please enter a valid 6-digit code');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await api.post('/auth/mfa/verify', { code });
      setBackupCodes(response.backupCodes || []);
      setSuccess('MFA has been successfully enabled!');
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 2000);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Invalid code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const disableMFA = async () => {
    if (!code || code.length !== 6) {
      setError('Please enter your current MFA code to disable');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await api.post('/auth/mfa/disable', { code });
      setSuccess('MFA has been successfully disabled!');
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 2000);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to disable MFA');
    } finally {
      setLoading(false);
    }
  };

  const renderSetupStep = () => (
    <div className="space-y-6">
      <div className="text-center">
        <Shield className="w-12 h-12 mx-auto mb-4 text-blue-500" />
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          Enable Two-Factor Authentication
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
          Add an extra layer of security to your account by enabling MFA with an authenticator app.
        </p>
      </div>

      <div className="space-y-4">
        <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
          <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">
            What you'll need:
          </h4>
          <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
            <li>• Authenticator app (Google Authenticator, Authy, etc.)</li>
            <li>• Your phone or device with the app installed</li>
          </ul>
        </div>

        <Button onClick={setupMFA} isLoading={loading} className="w-full">
          {loading ? 'Setting up...' : 'Set up MFA'}
        </Button>
      </div>
    </div>
  );

  const renderVerifyStep = () => (
    <div className="space-y-6">
      <div className="text-center">
        <QrCode className="w-12 h-12 mx-auto mb-4 text-blue-500" />
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          Scan QR Code
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
          Scan this QR code with your authenticator app, then enter the 6-digit code.
        </p>
      </div>

      {qrCode && (
        <div className="flex justify-center">
          <img
            src={qrCode}
            alt="MFA QR Code"
            className="w-48 h-48 border border-gray-200 dark:border-gray-700 rounded-lg"
          />
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Manual Entry Code (if QR doesn't work):
          </label>
          <code className="block p-2 bg-gray-100 dark:bg-gray-800 rounded text-sm font-mono break-all">
            {secret}
          </code>
        </div>

        <Input
          label="Enter 6-digit code"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          placeholder="000000"
          maxLength={6}
        />

        <Button onClick={verifyMFA} isLoading={loading} className="w-full">
          {loading ? 'Verifying...' : 'Verify & Enable'}
        </Button>
      </div>
    </div>
  );

  const renderDisableStep = () => (
    <div className="space-y-6">
      <div className="text-center">
        <AlertCircle className="w-12 h-12 mx-auto mb-4 text-red-500" />
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          Disable Two-Factor Authentication
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
          Enter your current MFA code to disable two-factor authentication.
        </p>
      </div>

      <div className="space-y-4">
        <Input
          label="Enter current 6-digit code"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          placeholder="000000"
          maxLength={6}
        />

        <Button onClick={disableMFA} isLoading={loading} variant="danger" className="w-full">
          {loading ? 'Disabling...' : 'Disable MFA'}
        </Button>
      </div>
    </div>
  );

  const renderBackupCodes = () => (
    <div className="space-y-6">
      <div className="text-center">
        <CheckCircle className="w-12 h-12 mx-auto mb-4 text-green-500" />
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          MFA Successfully Enabled!
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
          Save these backup codes in a secure place. You can use them to access your account if you lose your device.
        </p>
      </div>

      <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg">
        <h4 className="font-medium text-yellow-900 dark:text-yellow-100 mb-3">
          ⚠️ Backup Codes (One-time use)
        </h4>
        <div className="grid grid-cols-2 gap-2">
          {backupCodes.map((code, index) => (
            <code key={index} className="block p-2 bg-white dark:bg-gray-800 rounded text-sm font-mono text-center">
              {code}
            </code>
          ))}
        </div>
        <p className="text-xs text-yellow-800 dark:text-yellow-200 mt-3">
          Each code can only be used once. Store them securely and don't share them with anyone.
        </p>
      </div>

      <Button onClick={onClose} className="w-full">
        Done
      </Button>
    </div>
  );

  const renderCurrentStep = () => {
    switch (step) {
      case 'setup':
        return renderSetupStep();
      case 'verify':
        return renderVerifyStep();
      case 'disable':
        return renderDisableStep();
      default:
        return renderSetupStep();
    }
  };

  return (
    <Card className="max-w-md mx-auto">
      <div className="p-6">
        {success ? (
          <div className="space-y-6">
            <div className="text-center">
              <CheckCircle className="w-12 h-12 mx-auto mb-4 text-green-500" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                Success!
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                {success}
              </p>
            </div>
            {backupCodes.length > 0 && renderBackupCodes()}
          </div>
        ) : (
          <>
            {renderCurrentStep()}

            {error && (
              <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
              </div>
            )}

            <div className="mt-6 flex justify-end">
              <Button variant="ghost" onClick={onClose}>
                Cancel
              </Button>
            </div>
          </>
        )}
      </div>
    </Card>
  );
};
