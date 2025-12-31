import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Eye, EyeOff, DollarSign, Users, Star } from 'lucide-react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { api } from '../../lib/api';

interface PricingCard {
  id: string;
  name: string;
  description?: string;
  price: number;
  currency: string;
  interval: 'monthly' | 'yearly';
  features: string[];
  limitations?: string[];
  isPopular: boolean;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export const PricingManagement: React.FC = () => {
  const [pricingCards, setPricingCards] = useState<PricingCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<PricingCard | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: 0,
    currency: 'USD',
    interval: 'monthly' as 'monthly' | 'yearly',
    features: [] as string[],
    limitations: [] as string[],
    isPopular: false,
    isActive: true,
    sortOrder: 0,
  });
  const [currentFeature, setCurrentFeature] = useState('');
  const [currentLimitation, setCurrentLimitation] = useState('');

  useEffect(() => {
    loadPricingCards();
  }, []);

  const loadPricingCards = async () => {
    try {
      setLoading(true);
      const response = await api.get('/superadmin/pricing');
      setPricingCards(response.pricingCards);
    } catch (error) {
      console.error('Failed to load pricing cards:', error);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      price: 0,
      currency: 'USD',
      interval: 'monthly',
      features: [],
      limitations: [],
      isPopular: false,
      isActive: true,
      sortOrder: 0,
    });
    setCurrentFeature('');
    setCurrentLimitation('');
  };

  const handleCreate = async () => {
    try {
      await api.post('/superadmin/pricing', formData);
      setIsCreateModalOpen(false);
      resetForm();
      loadPricingCards();
    } catch (error) {
      console.error('Failed to create pricing card:', error);
    }
  };

  const handleUpdate = async () => {
    if (!editingCard) return;

    try {
      await api.patch(`/superadmin/pricing/${editingCard.id}`, formData);
      setEditingCard(null);
      resetForm();
      loadPricingCards();
    } catch (error) {
      console.error('Failed to update pricing card:', error);
    }
  };

  const handleDelete = async (cardId: string) => {
    if (!confirm('Are you sure you want to delete this pricing card?')) return;

    try {
      await api.delete(`/superadmin/pricing/${cardId}`);
      loadPricingCards();
    } catch (error) {
      console.error('Failed to delete pricing card:', error);
    }
  };

  const handleEdit = (card: PricingCard) => {
    setEditingCard(card);
    setFormData({
      name: card.name,
      description: card.description || '',
      price: card.price,
      currency: card.currency,
      interval: card.interval,
      features: card.features || [],
      limitations: card.limitations || [],
      isPopular: card.isPopular,
      isActive: card.isActive,
      sortOrder: card.sortOrder,
    });
  };

  const addFeature = () => {
    if (currentFeature.trim()) {
      setFormData(prev => ({
        ...prev,
        features: [...prev.features, currentFeature.trim()]
      }));
      setCurrentFeature('');
    }
  };

  const removeFeature = (index: number) => {
    setFormData(prev => ({
      ...prev,
      features: prev.features.filter((_, i) => i !== index)
    }));
  };

  const addLimitation = () => {
    if (currentLimitation.trim()) {
      setFormData(prev => ({
        ...prev,
        limitations: [...prev.limitations, currentLimitation.trim()]
      }));
      setCurrentLimitation('');
    }
  };

  const removeLimitation = (index: number) => {
    setFormData(prev => ({
      ...prev,
      limitations: prev.limitations.filter((_, i) => i !== index)
    }));
  };

  const seedDefaultPricing = async () => {
    try {
      await api.post('/superadmin/pricing/seed-default');
      loadPricingCards();
    } catch (error) {
      console.error('Failed to seed default pricing:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Pricing Management</h1>
          <p className="text-gray-600 dark:text-gray-400">Manage subscription plans and pricing</p>
        </div>
        <div className="flex gap-3">
          <Button onClick={seedDefaultPricing} variant="secondary">
            Seed Default Plans
          </Button>
          <Button onClick={() => setIsCreateModalOpen(true)} leftIcon={<Plus className="h-4 w-4" />}>
            Create Plan
          </Button>
        </div>
      </div>

      {/* Pricing Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {pricingCards.map((card) => (
          <Card key={card.id} className="relative">
            {card.isPopular && (
              <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                <Badge variant="success" >
                  <Star className="h-3 w-3 mr-1" />
                  Popular
                </Badge>
              </div>
            )}

            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2">
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                    {card.name}
                  </h3>
                  {!card.isActive && (
                    <Badge variant="secondary">
                      <EyeOff className="h-3 w-3 mr-1" />
                      Inactive
                    </Badge>
                  )}
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleEdit(card)}
                    leftIcon={<Edit className="h-4 w-4" />}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDelete(card.id)}
                    leftIcon={<Trash2 className="h-4 w-4" />}
                    className="text-red-600 hover:text-red-700"
                  >
                    Delete
                  </Button>
                </div>
              </div>

              <div className="mb-4">
                <div className="flex items-baseline">
                  <span className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                    ${card.price}
                  </span>
                  <span className="text-gray-600 dark:text-gray-400 ml-1">
                    /{card.interval}
                  </span>
                </div>
                {card.description && (
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                    {card.description}
                  </p>
                )}
              </div>

              <div className="space-y-3">
                <div>
                  <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
                    Features ({card.features?.length || 0})
                  </h4>
                  {card.features && card.features.length > 0 ? (
                    <ul className="space-y-1">
                      {card.features.slice(0, 3).map((feature, index) => (
                        <li key={index} className="text-xs text-gray-600 dark:text-gray-400 flex items-center">
                          <div className="w-1 h-1 bg-green-500 rounded-full mr-2"></div>
                          {feature}
                        </li>
                      ))}
                      {card.features.length > 3 && (
                        <li className="text-xs text-gray-500">
                          +{card.features.length - 3} more features
                        </li>
                      )}
                    </ul>
                  ) : (
                    <p className="text-xs text-gray-500">No features defined</p>
                  )}
                </div>

                {card.limitations && card.limitations.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-red-600 mb-2">
                      Limitations ({card.limitations.length})
                    </h4>
                    <ul className="space-y-1">
                      {card.limitations.slice(0, 2).map((limitation, index) => (
                        <li key={index} className="text-xs text-red-500 flex items-center">
                          <div className="w-1 h-1 bg-red-500 rounded-full mr-2"></div>
                          {limitation}
                        </li>
                      ))}
                      {card.limitations.length > 2 && (
                        <li className="text-xs text-red-400">
                          +{card.limitations.length - 2} more limitations
                        </li>
                      )}
                    </ul>
                  </div>
                )}
              </div>

              <div className="mt-4 pt-4 border-t border-gray-200 dark:border-slate-700">
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>Sort Order: {card.sortOrder}</span>
                  <span>Updated: {new Date(card.updatedAt).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {pricingCards.length === 0 && (
        <div className="text-center py-12">
          <DollarSign className="h-12 w-12 mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
            No Pricing Plans
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Get started by creating your first pricing plan or seeding the default plans.
          </p>
          <Button onClick={seedDefaultPricing} leftIcon={<Plus className="h-4 w-4" />}>
            Seed Default Plans
          </Button>
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal
        isOpen={isCreateModalOpen || !!editingCard}
        onClose={() => {
          setIsCreateModalOpen(false);
          setEditingCard(null);
          resetForm();
        }}
        title={editingCard ? 'Edit Pricing Plan' : 'Create Pricing Plan'}
        size="xl"
      >
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input
              label="Plan Name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Price"
                type="number"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                min="0"
                step="0.01"
              />

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Interval
                </label>
                <select
                  value={formData.interval}
                  onChange={(e) => setFormData({ ...formData, interval: e.target.value as 'monthly' | 'yearly' })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-slate-700 text-gray-900 dark:text-gray-100"
                >
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
            </div>
          </div>

          <Input
            label="Description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Brief description of the plan"
          />

          {/* Features */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Features
            </label>
            <div className="space-y-2">
              {formData.features.map((feature, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <span className="flex-1 text-sm p-2 bg-gray-50 dark:bg-slate-800 rounded">
                    {feature}
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => removeFeature(index)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <div className="flex space-x-2">
                <Input
                  value={currentFeature}
                  onChange={(e) => setCurrentFeature(e.target.value)}
                  placeholder="Add a feature..."
                  onKeyPress={(e) => e.key === 'Enter' && addFeature()}
                />
                <Button onClick={addFeature} size="sm">
                  Add
                </Button>
              </div>
            </div>
          </div>

          {/* Limitations */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Limitations (Optional)
            </label>
            <div className="space-y-2">
              {formData.limitations.map((limitation, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <span className="flex-1 text-sm p-2 bg-red-50 dark:bg-red-900/20 rounded">
                    {limitation}
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => removeLimitation(index)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <div className="flex space-x-2">
                <Input
                  value={currentLimitation}
                  onChange={(e) => setCurrentLimitation(e.target.value)}
                  placeholder="Add a limitation..."
                  onKeyPress={(e) => e.key === 'Enter' && addLimitation()}
                />
                <Button onClick={addLimitation} size="sm">
                  Add
                </Button>
              </div>
            </div>
          </div>

          {/* Settings */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex items-center space-x-3">
              <input
                id="isPopular"
                type="checkbox"
                checked={formData.isPopular}
                onChange={(e) => setFormData({ ...formData, isPopular: e.target.checked })}
                className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <label htmlFor="isPopular" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Mark as Popular
              </label>
            </div>

            <div className="flex items-center space-x-3">
              <input
                id="isActive"
                type="checkbox"
                checked={formData.isActive}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <label htmlFor="isActive" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Active Plan
              </label>
            </div>

            <Input
              label="Sort Order"
              type="number"
              value={formData.sortOrder}
              onChange={(e) => setFormData({ ...formData, sortOrder: parseInt(e.target.value) || 0 })}
              min="0"
            />
          </div>

          <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200 dark:border-slate-700">
            <Button
              variant="secondary"
              onClick={() => {
                setIsCreateModalOpen(false);
                setEditingCard(null);
                resetForm();
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={editingCard ? handleUpdate : handleCreate}
              disabled={!formData.name.trim()}
            >
              {editingCard ? 'Update Plan' : 'Create Plan'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
