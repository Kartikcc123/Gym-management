import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Search, Clock, ChevronRight, Plus, X, Loader2, Trash2 } from 'lucide-react';
import useAuth from '../hooks/useAuth';
import fitnessService from '../services/fitnessService';

const CATEGORIES = ['All', 'Workout', 'Nutrition', 'Recovery', 'Lifestyle'];

const BlogView = () => {
  const { user } = useAuth();
  const canPublish = ['admin', 'manager', 'trainer'].includes(user?.role);

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPost, setSelectedPost] = useState(null);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    category: 'Workout',
    readTime: '5 min',
    image: '',
    content: '',
  });

  const loadPosts = useCallback(async () => {
    try {
      setLoading(true);
      const list = await fitnessService.getPosts();
      setPosts(list);
    } catch (err) {
      console.error('Failed to load blog posts:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      const matchesCategory = activeCategory === 'All' || post.category === activeCategory;
      const matchesSearch =
        post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (post.content || '').toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [posts, activeCategory, searchQuery]);

  const handlePublish = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await fitnessService.createPost(formData);
      setShowPublishModal(false);
      setFormData({ title: '', category: 'Workout', readTime: '5 min', image: '', content: '' });
      await loadPosts();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to publish post');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (postId) => {
    if (!window.confirm('Delete this article?')) return;
    try {
      await fitnessService.deletePost(postId);
      setSelectedPost(null);
      await loadPosts();
    } catch (err) {
      alert(err.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <div className="min-h-screen bg-black text-white p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between gap-4">
          <div>
            <h2 className="text-3xl font-black italic uppercase text-white">
              Fitness <span className="text-red-600">Blog</span>
            </h2>
            <p className="text-zinc-500 text-sm">
              Insights and tips from IronForge elite trainers
            </p>
          </div>

          {/* Search & Publish */}
          <div className="flex gap-2 w-full md:w-auto">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 text-zinc-500" size={18} />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search articles..."
                className="bg-zinc-900 border border-zinc-800 text-sm text-white rounded-xl pl-10 pr-4 py-2 w-full md:w-64 focus:border-red-600 outline-none"
              />
            </div>

            {canPublish && (
              <button
                type="button"
                onClick={() => setShowPublishModal(true)}
                className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-xl flex items-center gap-1.5 text-xs font-bold"
                title="Publish Article"
              >
                <Plus size={18} /> Publish
              </button>
            )}
          </div>
        </div>

        {/* Category Filter */}
        <div className="flex gap-2 overflow-x-auto pb-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider border transition-all ${
                activeCategory === cat
                  ? 'bg-red-600 border-red-600 text-white'
                  : 'border-zinc-800 text-zinc-500 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Blog Grid */}
        {loading ? (
          <div className="py-20 flex justify-center text-zinc-500">
            <Loader2 className="animate-spin" />
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="text-center py-16 text-zinc-500 bg-zinc-950 border border-zinc-800 rounded-2xl">
            No articles published yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPosts.map((post) => (
              <article
                key={post._id}
                className="bg-zinc-950 border border-zinc-800 rounded-2xl overflow-hidden group hover:border-red-600/50 transition-all duration-300 flex flex-col"
              >
                <div className="h-48 overflow-hidden relative">
                  <img
                    src={post.image || 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800&q=80'}
                    alt={post.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  <div className="absolute top-4 left-4 bg-red-600 text-white text-[10px] font-black px-2 py-1 rounded uppercase">
                    {post.category}
                  </div>
                </div>

                <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-[10px] text-zinc-500 uppercase font-bold">
                      <Clock size={12} /> {post.readTime || '5 min'} Read
                    </div>
                    <h3 className="text-lg font-bold text-white leading-tight line-clamp-2 italic uppercase">
                      {post.title}
                    </h3>
                    <p className="text-zinc-500 text-sm line-clamp-3">{post.content}</p>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => setSelectedPost(post)}
                      className="flex items-center gap-1 text-red-500 text-xs font-black uppercase tracking-widest group-hover:gap-2 transition-all"
                    >
                      Read Full Story <ChevronRight size={14} />
                    </button>
                    {canPublish && (
                      <button
                        type="button"
                        onClick={() => handleDelete(post._id)}
                        className="text-zinc-600 hover:text-red-500 p-1"
                        title="Delete Post"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* FULL ARTICLE READER MODAL */}
      {selectedPost && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto relative">
            <button
              type="button"
              onClick={() => setSelectedPost(null)}
              className="absolute right-4 top-4 bg-black/60 p-2 rounded-full text-zinc-300 hover:text-white z-10"
            >
              <X size={18} />
            </button>
            <img
              src={selectedPost.image || 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800&q=80'}
              alt={selectedPost.title}
              className="w-full h-56 object-cover"
            />
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-3 text-xs text-zinc-400">
                <span className="bg-red-600 text-white px-2 py-0.5 rounded font-bold uppercase text-[10px]">
                  {selectedPost.category}
                </span>
                <span>{selectedPost.readTime || '5 min'} read</span>
                {selectedPost.author?.name && <span>By {selectedPost.author.name}</span>}
              </div>
              <h2 className="text-2xl font-black italic uppercase text-white">{selectedPost.title}</h2>
              <p className="text-zinc-300 text-sm leading-relaxed whitespace-pre-line">
                {selectedPost.content}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* PUBLISH MODAL */}
      {showPublishModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 w-full max-w-lg rounded-2xl p-6 relative shadow-2xl">
            <button
              type="button"
              onClick={() => setShowPublishModal(false)}
              className="absolute right-4 top-4 text-zinc-500 hover:text-white"
            >
              <X size={20} />
            </button>
            <h2 className="text-xl font-bold text-white mb-5">Publish New Article</h2>

            <form onSubmit={handlePublish} className="space-y-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                  >
                    <option value="Workout">Workout</option>
                    <option value="Nutrition">Nutrition</option>
                    <option value="Recovery">Recovery</option>
                    <option value="Lifestyle">Lifestyle</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Read Time</label>
                  <input
                    type="text"
                    value={formData.readTime}
                    onChange={(e) => setFormData({ ...formData, readTime: e.target.value })}
                    className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Cover Image URL (Optional)</label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={formData.image}
                  onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                  className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Article Content</label>
                <textarea
                  rows="5"
                  required
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-lg disabled:opacity-50"
              >
                {submitting ? 'Publishing...' : 'Publish Article'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BlogView;
