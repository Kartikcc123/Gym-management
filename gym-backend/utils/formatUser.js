const formatUserResponse = (user) => {
  if (!user) return null;

  const subscription = user.subscription || {
    plan: user.membershipPlan || 'None',
    status: user.membershipPlan && user.membershipPlan !== 'None' ? 'active' : 'inactive',
    price: 0,
    currency: 'INR',
    paymentMethod: '',
  };

  const isSubscriptionActive =
    subscription.status === 'active' &&
    subscription.plan &&
    subscription.plan !== 'None' &&
    (!subscription.endDate || new Date(subscription.endDate) > new Date());

  const activePlan = isSubscriptionActive ? subscription.plan : null;

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    plan: activePlan,
    membershipPlan: user.membershipPlan || subscription.plan || 'None',
    profile: {
      age: user.profile?.age ?? '',
      height: user.profile?.height ?? '',
      weight: user.profile?.weight ?? '',
      goal: user.profile?.goal || 'General Fitness',
      phone: user.profile?.phone || '',
      avatar: user.profile?.avatar || '',
    },
    subscription: {
      plan: subscription.plan || 'None',
      status: isSubscriptionActive ? 'active' : (subscription.status === 'active' ? 'expired' : subscription.status || 'inactive'),
      price: subscription.price || 0,
      currency: subscription.currency || 'INR',
      paymentMethod: subscription.paymentMethod || '',
      startDate: subscription.startDate || null,
      endDate: subscription.endDate || null,
    },
    createdAt: user.createdAt,
  };
};

module.exports = { formatUserResponse };
