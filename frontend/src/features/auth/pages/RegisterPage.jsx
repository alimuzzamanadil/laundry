import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Store, User } from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth';
import { AuthForm } from '../components/AuthForm';
import { Input } from '../../../components/Input';
import { Button } from '../../../components/Button';

const ROLE_OPTIONS = [
  {
    key: 'CUSTOMER',
    title: 'Customer',
    description: 'Book laundry pickups, browse local shops, and track your orders.',
    icon: User,
    accent: 'bg-sky-50 text-sky-600 border-sky-100',
  },
  {
    key: 'SHOP_OWNER',
    title: 'Shop Owner',
    description: 'Register your laundry shop, set custom pricing, and manage orders.',
    icon: Store,
    accent: 'bg-emerald-50 text-emerald-600 border-emerald-100',
  },
];

export const RegisterPage = () => {
  const [selectedRole, setSelectedRole] = useState(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    address: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.id]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const payload = {
        name: form.name,
        email: form.email,
        phone: form.phone,
        password: form.password,
        role: selectedRole,
        ...(form.address ? { address: form.address } : {}),
      };

      const user = await register(payload);
      if (user.role === 'SHOP_OWNER') {
        navigate('/shops/register');
      } else {
        navigate('/services');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!selectedRole) {
    return (
      <div className="py-10 max-w-2xl mx-auto space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-slate-900">Get Started with FoldDash</h1>
          <p className="text-sm text-slate-500">
            Choose how you want to join the platform
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {ROLE_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  setError('');
                  setSelectedRole(opt.key);
                }}
                className="bg-white border border-slate-200 rounded-2xl p-6 text-left shadow-sm hover:shadow-md hover:border-primary-400 transition-all flex flex-col justify-between space-y-5 group"
              >
                <div className="space-y-4">
                  <div className={`w-12 h-12 rounded-xl border flex items-center justify-center ${opt.accent}`}>
                    <Icon size={22} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 group-hover:text-primary-600 transition-colors">
                      {opt.title}
                    </h2>
                    <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                      {opt.description}
                    </p>
                  </div>
                </div>

                <span className="text-xs font-semibold text-primary-600">
                  Register as {opt.title} →
                </span>
              </button>
            );
          })}
        </div>

        <p className="text-center text-xs text-slate-500">
          Delivery staff &amp; branch managers receive accounts from their manager —{' '}
          <Link to="/login" className="text-primary-600 font-semibold hover:underline">
            Sign In here
          </Link>
        </p>
      </div>
    );
  }

  const activeRoleMeta = ROLE_OPTIONS.find((r) => r.key === selectedRole);

  return (
    <div className="py-8">
      <div className="max-w-md mx-auto mb-3">
        <button
          type="button"
          onClick={() => {
            setError('');
            setSelectedRole(null);
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-600 hover:underline"
        >
          <ArrowLeft size={14} />
          Change Account Type ({activeRoleMeta?.title})
        </button>
      </div>

      <AuthForm
        title={`Register as ${activeRoleMeta?.title}`}
        subtitle={activeRoleMeta?.description}
        onSubmit={handleSubmit}
      >
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-lg">
            {error}
          </div>
        )}

        <Input
          label="Full Name"
          id="name"
          required
          value={form.name}
          onChange={handleChange}
          placeholder="Jane Doe"
        />

        <Input
          label="Email Address"
          id="email"
          type="email"
          required
          value={form.email}
          onChange={handleChange}
          placeholder="jane@example.com"
        />

        <Input
          label="Phone Number"
          id="phone"
          required={selectedRole !== 'CUSTOMER'}
          value={form.phone}
          onChange={handleChange}
          placeholder="+1 (555) 000-0000"
        />

        {selectedRole === 'CUSTOMER' && (
          <Input
            label="Default Pickup Address (Optional)"
            id="address"
            value={form.address}
            onChange={handleChange}
            placeholder="123 Main St, Apt 4B"
          />
        )}

        {selectedRole === 'SHOP_OWNER' && (
          <Input
            label="Business City / Area"
            id="address"
            required
            value={form.address}
            onChange={handleChange}
            placeholder="e.g. Downtown, Metro City"
          />
        )}

        <Input
          label="Password"
          id="password"
          type="password"
          required
          minLength={6}
          value={form.password}
          onChange={handleChange}
          placeholder="At least 6 characters"
        />

        <Button type="submit" className="w-full mt-2" disabled={loading}>
          {loading ? 'Creating Account...' : `Create ${activeRoleMeta?.title} Account`}
        </Button>

        <p className="text-center text-xs text-slate-500 mt-4">
          Already registered?{' '}
          <Link to="/login" className="text-primary-600 font-semibold hover:underline">
            Sign In
          </Link>
        </p>
      </AuthForm>
    </div>
  );
};
