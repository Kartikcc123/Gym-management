import React, { useEffect, useState } from 'react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import '../components/features/landing/landing.css';
import Modal from '../components/ui/Modal';
import publicService from '../services/publicservice';
import { SkeletonCard } from "../components/ui/skeleton"

const BlogPage = () => {
  const [posts, setPosts] = useState([]);
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [selectedPost, setSelectedPost] = useState(null);

  useEffect(() => {
    setLoading(true);
    publicService
      .getPosts(category)
      .then(setPosts)
      .catch(() => setPosts([]))
      .finally(() => setLoading(false));
  }, [category]);

  return (
    <div className="lp">
      <Navbar />

      <section className="lp-page-hero" style={{ paddingBottom: '3rem' }}>
        <div className="lp-wrap">
          <span className="lp-tag lp-enter" style={{ '--i': 0 }}>Knowledge Base</span>
          <h1 className="lp-title lp-enter" style={{ '--i': 1 }}>
            IRONPULSE Training <em>Journal</em>
          </h1>
          <div className="lp-filters lp-enter" role="group" aria-label="Filter articles" style={{ '--i': 2, marginTop: '2rem', width: 'fit-content', maxWidth: '100%' }}>
            {['All', 'Workout', 'Nutrition', 'Recovery', 'Lifestyle'].map((cat) => (
              <button key={cat} onClick={() => setCategory(cat)} aria-pressed={category === cat} className="lp-filter">
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      <main className="lp-wrap" style={{ paddingBlock: '2rem var(--section)' }}>
        {loading ? (
          <div className="lp-grid3">
            {[...Array(3)].map((_, i) => <SkeletonCard key={i} className="h-72" />)}
          </div>
        ) : posts.length === 0 ? (
          <div className="lp-empty">No articles published in this category yet.</div>
        ) : (
          <div className="lp-grid3">
            {posts.map((post) => (
              <button key={post._id} onClick={() => setSelectedPost(post)} className="lp-card lp-post">
                <div className="lp-media lp-media--fallback" style={{ height: '13rem', width: '100%' }}>
                  <img
                    src={post.image || 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800&q=80'}
                    alt=""
                    loading="lazy"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                </div>
                <div className="lp-pad">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: 'var(--fs-xs)' }}>
                    <span className="lp-tag">{post.category}</span>
                    <span className="lp-muted">{post.readTime || '5 min'}</span>
                  </div>
                  <h3 style={{ marginTop: '1rem', fontSize: 'var(--fs-lg)', fontWeight: 600, lineHeight: 1.25 }}>{post.title}</h3>
                  <p className="lp-muted lp-clamp" style={{ marginTop: '0.5rem', fontSize: 'var(--fs-sm)' }}>{post.content}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </main>

      <Modal open={Boolean(selectedPost)} onClose={() => setSelectedPost(null)} title={selectedPost?.title} maxWidth="max-w-2xl">
        {selectedPost && (
          <div className="space-y-4">
            <img src={selectedPost.image} alt={selectedPost.title} className="w-full h-60 object-cover rounded-xl" />
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="text-[#D5F34B] font-semibold">{selectedPost.category}</span>
              <span>By {selectedPost.author?.name || 'IRONPULSE Coach'} · {selectedPost.readTime}</span>
            </div>
            <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">{selectedPost.content}</p>
          </div>
        )}
      </Modal>
      <Footer />
    </div>
  );
};

export default BlogPage;