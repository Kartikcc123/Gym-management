import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  User, Mail, Ruler, Weight, Activity,
  Edit2, Save, X, Camera, Dumbbell, CheckCircle, AlertCircle, Loader2
} from 'lucide-react';
import useAuth from '../../../hooks/useAuth';

const cmToFeet = (cm) => {
  if (!cm && cm !== 0) return '';
  const num = Number(cm);
  if (!num || Number.isNaN(num)) return '';
  return Number((num / 30.48).toFixed(1));
};

const feetToCm = (ft) => {
  if (ft === '' || ft === null || ft === undefined) return '';
  const num = Number(ft);
  if (Number.isNaN(num) || num <= 0) return '';
  return Math.round(num * 30.48);
};

const compressImageFile = (file, maxSize = 320) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > height) {
          if (width > maxSize) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          }
        } else if (height > maxSize) {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = event.target.result;
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });

const UserProfile = () => {
  const { user, updateProfile } = useAuth();
  const fileInputRef = useRef(null);

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    age: '',
    heightFeet: '',
    weight: '',
    goal: 'General Fitness',
  });

  // Load user data into form when user changes
  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        age: user.profile?.age ?? '',
        heightFeet: cmToFeet(user.profile?.height),
        weight: user.profile?.weight ?? '',
        goal: user.profile?.goal || 'General Fitness',
      });
      setAvatarPreview(user.profile?.avatar || '');
    }
  }, [user]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleCameraClick = () => {
    fileInputRef.current?.click();
  };

  const handlePhotoSelected = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setFeedback({ type: 'error', text: 'Please select a valid image file (JPG, PNG, WebP).' });
      return;
    }

    try {
      setIsUploadingPhoto(true);
      setFeedback(null);
      const dataUrl = await compressImageFile(file, 320);
      setAvatarPreview(dataUrl);

      await updateProfile({
        profile: {
          avatar: dataUrl,
        },
      });
      setFeedback({ type: 'success', text: 'Profile picture updated!' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Failed to upload profile picture.',
      });
    } finally {
      setIsUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    setFeedback(null);

    try {
      const heightCm = feetToCm(formData.heightFeet);
      if (formData.heightFeet !== '' && (heightCm < 50 || heightCm > 300)) {
        setFeedback({ type: 'error', text: 'Height must be between 2.0 and 9.5 ft.' });
        setIsSaving(false);
        return;
      }

      const updates = {
        name: formData.name,
        profile: {
          age: formData.age === '' ? '' : Number(formData.age),
          height: heightCm,
          weight: formData.weight === '' ? '' : Number(formData.weight),
          goal: formData.goal,
          avatar: avatarPreview,
        },
      };

      await updateProfile(updates);
      setIsEditing(false);
      setFeedback({ type: 'success', text: 'Profile saved to your account.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to save profile. Please try again.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Calculate BMI using feet -> meters
  const calculateBMI = () => {
    if (formData.heightFeet && formData.weight) {
      const heightInMeters = Number(formData.heightFeet) * 0.3048;
      if (heightInMeters > 0) {
        return (Number(formData.weight) / (heightInMeters * heightInMeters)).toFixed(1);
      }
    }
    return '--';
  };

  const bmiValue = calculateBMI();
  const bmiLabel =
    bmiValue === '--'
      ? ''
      : Number(bmiValue) < 18.5
      ? 'Underweight'
      : Number(bmiValue) < 25
      ? 'Healthy'
      : 'Overweight';

  const activePlanLabel =
    user?.subscription?.status === 'active' && user?.subscription?.plan !== 'None'
      ? `${user.subscription.plan} Plan`
      : user?.plan && user.plan !== 'None'
      ? `${user.plan} Plan`
      : 'No Active Plan';

  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
  };

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="max-w-4xl mx-auto space-y-6"
    >
      {feedback && (
        <div
          className={`flex items-center gap-2 p-4 rounded-xl border text-sm font-medium ${
            feedback.type === 'success'
              ? 'bg-green-900/20 border-green-500/40 text-green-400'
              : 'bg-red-900/20 border-red-500/40 text-red-400'
          }`}
        >
          {feedback.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* HEADER SECTION */}
      <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6 md:p-8 flex flex-col md:flex-row items-center gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-red-600/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />

        {/* Hidden Photo File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handlePhotoSelected}
          className="hidden"
        />

        {/* Avatar + Camera Upload Trigger */}
        <div className="relative group">
          <div
            onClick={handleCameraClick}
            className="w-24 h-24 md:w-32 md:h-32 rounded-full bg-zinc-800 border-4 border-black flex items-center justify-center text-3xl font-black text-zinc-500 overflow-hidden shadow-2xl uppercase cursor-pointer"
            title="Click to upload profile picture"
          >
            {avatarPreview ? (
              <img
                src={avatarPreview}
                alt={user?.name || 'Profile'}
                className="w-full h-full object-cover"
              />
            ) : (
              user?.name?.charAt(0) || 'U'
            )}
          </div>
          <button
            type="button"
            disabled={isUploadingPhoto}
            onClick={handleCameraClick}
            aria-label="Upload Profile Picture"
            title="Upload Profile Picture"
            className="absolute bottom-0 right-0 bg-red-600 p-2 rounded-full text-white border-4 border-black hover:bg-red-700 transition-colors shadow-lg disabled:opacity-60"
          >
            {isUploadingPhoto ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />}
          </button>
        </div>

        {/* Name & Plan */}
        <div className="text-center md:text-left flex-1">
          <h2 className="text-2xl md:text-3xl font-black italic text-white uppercase">{user?.name}</h2>
          <p className="text-zinc-400 flex items-center justify-center md:justify-start gap-2 mt-1">
            <Mail size={14} /> {user?.email}
          </p>

          <div className="mt-4 flex flex-wrap gap-3 justify-center md:justify-start">
            <span className="px-3 py-1 bg-red-600/10 border border-red-600/30 text-red-500 text-xs font-bold uppercase rounded-full tracking-wider">
              {activePlanLabel}
            </span>
            <span className="px-3 py-1 bg-zinc-800 border border-zinc-700 text-zinc-400 text-xs font-bold uppercase rounded-full tracking-wider">
              {user?.role || 'Member'}
            </span>
          </div>
        </div>

        {/* Edit Toggle */}
        <div className="absolute top-6 right-6">
          {!isEditing ? (
            <button
              type="button"
              onClick={() => {
                setFeedback(null);
                setIsEditing(true);
              }}
              className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors text-sm"
            >
              <Edit2 size={16} /> Edit Profile
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setIsEditing(false)}
                className="p-2 bg-zinc-800 rounded-full hover:bg-zinc-700 text-white transition-colors disabled:opacity-50"
              >
                <X size={18} />
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleSave}
                className="p-2 bg-green-600 rounded-full hover:bg-green-700 text-white transition-colors shadow-lg shadow-green-900/20 disabled:opacity-50"
              >
                {isSaving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* STATS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Height (Feet) */}
        <div className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl relative group hover:border-zinc-700 transition-colors">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-blue-900/20 rounded-xl text-blue-500"><Ruler size={24} /></div>
            <span className="text-xs text-zinc-500 font-bold uppercase tracking-wider">Height</span>
          </div>
          <div className="flex items-baseline gap-1">
            {isEditing ? (
              <input
                type="number"
                step="0.1"
                min="2"
                max="9.5"
                name="heightFeet"
                value={formData.heightFeet}
                onChange={handleChange}
                className="bg-black border border-zinc-700 rounded p-1 w-24 text-white font-bold focus:border-blue-500 outline-none"
                placeholder="5.8"
              />
            ) : (
              <span className="text-3xl font-black text-white italic">
                {formData.heightFeet !== '' ? formData.heightFeet : '--'}
              </span>
            )}
            <span className="text-zinc-500 font-bold">ft</span>
          </div>
        </div>

        {/* Weight */}
        <div className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl relative group hover:border-zinc-700 transition-colors">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-red-900/20 rounded-xl text-red-500"><Weight size={24} /></div>
            <span className="text-xs text-zinc-500 font-bold uppercase tracking-wider">Weight</span>
          </div>
          <div className="flex items-baseline gap-1">
            {isEditing ? (
              <input
                type="number"
                name="weight"
                value={formData.weight}
                onChange={handleChange}
                className="bg-black border border-zinc-700 rounded p-1 w-24 text-white font-bold focus:border-red-500 outline-none"
                placeholder="kg"
              />
            ) : (
              <span className="text-3xl font-black text-white italic">{formData.weight || '--'}</span>
            )}
            <span className="text-zinc-500 font-bold">kg</span>
          </div>
        </div>

        {/* BMI Calculator (Auto) */}
        <div className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl relative group hover:border-zinc-700 transition-colors">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-green-900/20 rounded-xl text-green-500"><Activity size={24} /></div>
            <span className="text-xs text-zinc-500 font-bold uppercase tracking-wider">BMI</span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-black text-white italic">{bmiValue}</span>
            {bmiLabel && <span className="text-xs text-zinc-500 ml-2">{bmiLabel}</span>}
          </div>
        </div>
      </div>

      {/* ADDITIONAL DETAILS FORM */}
      <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6 md:p-8">
        <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
          <User size={20} className="text-red-600" /> Personal Details
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-xs text-zinc-500 uppercase font-bold">Full Name</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              disabled={!isEditing}
              className="w-full bg-black border border-zinc-800 rounded-lg p-3 text-white disabled:text-zinc-400 disabled:border-transparent focus:border-red-600 focus:outline-none transition-colors"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs text-zinc-500 uppercase font-bold">Age</label>
            <input
              type="number"
              name="age"
              value={formData.age}
              onChange={handleChange}
              disabled={!isEditing}
              className="w-full bg-black border border-zinc-800 rounded-lg p-3 text-white disabled:text-zinc-400 disabled:border-transparent focus:border-red-600 focus:outline-none transition-colors"
            />
          </div>

          <div className="md:col-span-2 space-y-2">
            <label className="text-xs text-zinc-500 uppercase font-bold">Current Goal</label>
            <div className="relative">
              <Dumbbell className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600" size={16} />
              <input
                type="text"
                name="goal"
                value={formData.goal}
                onChange={handleChange}
                disabled={!isEditing}
                placeholder="e.g. Build Muscle, Lose Fat"
                className="w-full bg-black border border-zinc-800 rounded-lg p-3 pl-10 text-white disabled:text-zinc-400 disabled:border-transparent focus:border-red-600 focus:outline-none transition-colors"
              />
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default UserProfile;
