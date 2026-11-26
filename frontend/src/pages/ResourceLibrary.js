import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API, AuthContext } from '../App';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { toast } from 'sonner';
import { ArrowLeft, BookOpen, Heart, MessageCircle, Users, Plus, ExternalLink } from 'lucide-react';

const ResourceLibrary = () => {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [newResource, setNewResource] = useState({
    title: '',
    content: '',
    url: '',
    category: 'communication'
  });
  const [circles, setCircles] = useState([]);
  const [customCategories, setCustomCategories] = useState([]);
  const [showNewCategoryInput, setShowNewCategoryInput] = useState(false);
  const [newCategoryData, setNewCategoryData] = useState({ value: '', label: '' });

  useEffect(() => {
    fetchCircles();
    fetchResources();
  }, []);

  const fetchCircles = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/circles`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCircles(response.data);
      
      // Use custom categories from first circle if available
      if (response.data[0]?.resource_categories && response.data[0].resource_categories.length > 0) {
        setCustomCategories(response.data[0].resource_categories);
      }
    } catch (error) {
      console.error('Failed to fetch circles:', error);
    }
  };

  const fetchResources = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/resources`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Enrich resources with creator information
      const enrichedResources = await Promise.all(
        response.data.map(async (resource) => {
          if (resource.created_by) {
            try {
              const userRes = await axios.get(`${API}/users/${resource.created_by}`, {
                headers: { Authorization: `Bearer ${token}` }
              });
              return { ...resource, creator: userRes.data };
            } catch (error) {
              return resource;
            }
          }
          return resource;
        })
      );
      
      setResources(enrichedResources);

      // If no resources exist, create default ones
      if (response.data.length === 0) {
        await createDefaultResources();
      }
    } catch (error) {
      console.error('Failed to fetch resources:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddResource = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        `${API}/resources`,
        newResource,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Resource added successfully! 📚');
      setAddDialogOpen(false);
      setNewResource({ title: '', content: '', url: '', category: 'communication' });
      fetchResources();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add resource');
    }
  };

  const handleCreateNewCategory = async () => {
    if (!newCategoryData.label || !newCategoryData.value) {
      toast.error('Please provide both category name and ID');
      return;
    }

    if (!circles[0]) {
      toast.error('No circle found');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const updatedCategories = [...customCategories, { ...newCategoryData }];
      
      await axios.put(
        `${API}/circles/${circles[0].id}`,
        { resource_categories: updatedCategories },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setCustomCategories(updatedCategories);
      setNewCategoryData({ value: '', label: '' });
      setShowNewCategoryInput(false);
      toast.success(`Category "${newCategoryData.label}" created! 🎉`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create category');
    }
  };

  const createDefaultResources = async () => {
    const defaultResources = [
      {
        title: 'Understanding Ring Theory',
        content: `Ring Theory is a model for providing support during crisis. Imagine concentric circles:\n\n• Inner Circle (Center): The person experiencing crisis\n• Middle Circle: Close family, primary caregivers\n• Outer Circle: Friends, extended family, community\n\nKey Rule: Comfort IN, Dump OUT\n\n- Support flows inward toward the center\n- Stress, venting, and anxiety flow outward\n- Each circle supports those closer to the center\n- Never complain to someone in a circle closer to the center than you\n\nThis ensures the person at the center receives pure support without being burdened by others' emotions.`,
        category: 'ring_theory',
        ring_level: null
      },
      {
        title: 'How to Support Without Advice',
        content: `Supporting someone doesn't mean fixing their problems. Here's how to help:\n\n1. Listen Actively\n   - Give full attention\n   - Don't interrupt\n   - Acknowledge their feelings\n\n2. Validate Emotions\n   - "That sounds really hard"\n   - "I can understand why you feel that way"\n   - Avoid "at least" statements\n\n3. Offer Specific Help\n   - "Can I bring dinner Tuesday?"\n   - "I'm free to drive you to appointments"\n   - Concrete actions, not vague offers\n\n4. Follow Their Lead\n   - Ask what they need\n   - Respect boundaries\n   - Don't assume you know best\n\nRemember: Presence matters more than words.`,
        category: 'communication',
        ring_level: 'middle'
      },
      {
        title: 'Self-Care for Caregivers',
        content: `Taking care of yourself isn't selfish—it's essential. You can't pour from an empty cup.\n\nDaily Practices:\n• Set boundaries on your time and energy\n• Take regular breaks, even if short\n• Maintain your own health appointments\n• Stay connected with your support system\n\nWarning Signs of Burnout:\n- Constant exhaustion\n- Increased irritability\n- Feeling resentful\n- Neglecting your own needs\n\nWhat Helps:\n1. Accept help from outer circles\n2. Take guilt-free breaks\n3. Join a caregiver support group\n4. Practice saying no\n5. Seek professional support if needed\n\nYou're doing important work. Your wellbeing matters.`,
        category: 'self_care',
        ring_level: 'middle'
      },
      {
        title: 'Being Part of the Outer Circle',
        content: `The outer circle plays a vital support role. Here's how to help effectively:\n\n1. Offer Specific, Practical Help\n   - "I'll drop off groceries Saturday"\n   - "Can I mow the lawn this week?"\n   - Don't wait to be asked\n\n2. Check In Regularly\n   - Brief messages of support\n   - "Thinking of you"\n   - No response needed\n\n3. Support the Supporters\n   - Middle circle needs support too\n   - Give primary caregivers breaks\n   - Listen to their stress\n\n4. What NOT to Do\n   - Don't ask for updates constantly\n   - Don't share opinions about treatment\n   - Don't make it about you\n   - Don't disappear\n\nYour consistent, quiet support matters more than you know.`,
        category: 'ring_theory',
        ring_level: 'outer'
      },
      {
        title: 'Effective Communication in Crisis',
        content: `Clear communication reduces stress for everyone. Follow these guidelines:\n\n1. For Inner Circle:\n   - Express needs directly\n   - It's okay to say "I need space"\n   - You don't owe explanations\n   - Set boundaries guilt-free\n\n2. For Middle Circle:\n   - Be the information hub\n   - Give regular updates\n   - Coordinate helpers\n   - Protect inner circle's energy\n\n3. For Outer Circle:\n   - Ask middle circle for updates\n   - Offer specific help\n   - Respect response times\n   - Be patient and available\n\nUniversal Guidelines:\n• Text before calling\n• Be specific in offers\n• Accept "no" gracefully\n• Follow through on commitments`,
        category: 'communication',
        ring_level: null
      },
      {
        title: 'Managing Difficult Emotions',
        content: `Crisis brings up complex feelings. All emotions are valid.\n\nCommon Emotions:\n• Fear and anxiety\n• Anger and frustration\n• Guilt and helplessness\n• Grief and sadness\n• Hope and gratitude\n\nHealthy Processing:\n1. Acknowledge feelings without judgment\n2. Share with appropriate circles (remember: dump OUT)\n3. Physical activity helps release stress\n4. Journaling or reflection\n5. Professional support when needed\n\nFor Inner Circle:\n- You're allowed to feel everything\n- Bad days don't mean you're not coping\n- Ask for what you need\n\nFor Caregivers:\n- Your feelings matter too\n- Find outlets in outer circles\n- Self-compassion is crucial\n\nEmotions aren't problems to fix—they're information to honor.`,
        category: 'self_care',
        ring_level: null
      }
    ];

    try {
      const token = localStorage.getItem('token');
      for (const resource of defaultResources) {
        await axios.post(`${API}/resources`, resource, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }
      await fetchResources();
    } catch (error) {
      console.error('Failed to create default resources:', error);
    }
  };

  // Use custom categories if available, otherwise use defaults
  const categories = customCategories.length > 0 
    ? customCategories 
    : [
        { value: 'ring_theory', label: 'Ring Theory' },
        { value: 'communication', label: 'Communication' },
        { value: 'self_care', label: 'Self-Care' }
      ];

  const filteredResources = selectedCategory === 'all'
    ? resources
    : resources.filter(r => r.category === selectedCategory);

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'ring_theory':
        return <Users className="w-5 h-5" />;
      case 'communication':
        return <MessageCircle className="w-5 h-5" />;
      case 'self_care':
        return <Heart className="w-5 h-5" />;
      default:
        return <BookOpen className="w-5 h-5" />;
    }
  };

  const getCategoryColor = (category) => {
    switch (category) {
      case 'ring_theory':
        return 'from-cyan-500 to-blue-500';
      case 'communication':
        return 'from-emerald-500 to-green-500';
      case 'self_care':
        return 'from-pink-500 to-rose-500';
      default:
        return 'from-purple-500 to-indigo-500';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" data-testid="resource-library">
      {/* Header */}
      <div className="glass-dark border-b border-cyan-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate('/dashboard')}
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Resource Library</h1>
                <p className="text-sm text-gray-600">Micro-lessons on Ring Theory, care, and support</p>
              </div>
            </div>
            
            <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
              <DialogTrigger asChild>
                <Button className="btn-primary">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Resource
                </Button>
              </DialogTrigger>
              <DialogContent className="glass max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Add New Resource</DialogTitle>
                  <DialogDescription>
                    Share a helpful article, link, or tip with your circle
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleAddResource} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="resource-title">Title *</Label>
                    <Input
                      id="resource-title"
                      placeholder="e.g., How to Ask for Help"
                      value={newResource.title}
                      onChange={(e) => setNewResource({ ...newResource, title: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="resource-category">Category *</Label>
                    <Select value={newResource.category} onValueChange={(value) => setNewResource({ ...newResource, category: value })}>
                      <SelectTrigger id="resource-category">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map(cat => (
                          <SelectItem key={cat.value} value={cat.value}>
                            {cat.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    
                    {/* Create New Category Button */}
                    {!showNewCategoryInput ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setShowNewCategoryInput(true)}
                        className="w-full text-xs"
                      >
                        <Plus className="w-3 h-3 mr-1" />
                        Create New Category
                      </Button>
                    ) : (
                      <div className="border rounded-lg p-3 space-y-2 bg-gray-50">
                        <p className="text-xs font-medium text-gray-700">New Category</p>
                        <Input
                          placeholder="Category Name (e.g., Middle Circle Tips)"
                          value={newCategoryData.label}
                          onChange={(e) => setNewCategoryData({ 
                            ...newCategoryData, 
                            label: e.target.value,
                            value: e.target.value.toLowerCase().replace(/\s+/g, '_')
                          })}
                          className="text-sm"
                        />
                        <Input
                          placeholder="Category ID (auto-generated)"
                          value={newCategoryData.value}
                          onChange={(e) => setNewCategoryData({ ...newCategoryData, value: e.target.value })}
                          className="text-sm"
                          disabled
                        />
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            size="sm"
                            onClick={handleCreateNewCategory}
                            className="flex-1"
                          >
                            Create
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setShowNewCategoryInput(false);
                              setNewCategoryData({ value: '', label: '' });
                            }}
                            className="flex-1"
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="resource-url">Link (Optional)</Label>
                    <Input
                      id="resource-url"
                      type="url"
                      placeholder="https://example.com/article"
                      value={newResource.url}
                      onChange={(e) => setNewResource({ ...newResource, url: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="resource-content">Description or Summary *</Label>
                    <Textarea
                      id="resource-content"
                      placeholder="Brief description or key takeaways from this resource..."
                      value={newResource.content}
                      onChange={(e) => setNewResource({ ...newResource, content: e.target.value })}
                      rows={6}
                      required
                      className="resize-none"
                    />
                  </div>

                  <Button type="submit" className="w-full btn-primary">
                    Add Resource
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Category Tabs */}
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="space-y-6">
          <TabsList className={`grid w-full max-w-2xl`} style={{ gridTemplateColumns: `repeat(${categories.length + 1}, minmax(0, 1fr))` }}>
            <TabsTrigger value="all">All</TabsTrigger>
            {categories.map(cat => (
              <TabsTrigger key={cat.value} value={cat.value}>
                {cat.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredResources.map((resource) => (
              <Card key={resource.id} className="glass border-none shadow-lg hover:shadow-xl transition-all" data-testid={`resource-${resource.id}`}>
                <CardHeader>
                  <div className="flex items-start gap-3">
                    <div className={`w-12 h-12 bg-gradient-to-r ${getCategoryColor(resource.category)} rounded-xl flex items-center justify-center text-white flex-shrink-0`}>
                      {getCategoryIcon(resource.category)}
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-lg">{resource.title}</CardTitle>
                      <CardDescription className="mt-1">
                        {resource.category.replace('_', ' ').charAt(0).toUpperCase() + resource.category.replace('_', ' ').slice(1)}
                        {resource.ring_level && ` • ${resource.ring_level.charAt(0).toUpperCase() + resource.ring_level.slice(1)} Ring`}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="prose prose-sm max-w-none">
                    <p className="text-gray-700 whitespace-pre-line">{resource.content}</p>
                  </div>
                  {resource.url && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-4"
                      onClick={() => window.open(resource.url, '_blank')}
                    >
                      <ExternalLink className="w-3 h-3 mr-2" />
                      View Resource
                    </Button>
                  )}
                  {resource.created_by && (
                    <p className="text-xs text-gray-500 mt-3">
                      Added by {resource.creator?.name || 'circle member'}
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          {filteredResources.length === 0 && (
            <div className="text-center py-20">
              <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">No resources found in this category</p>
            </div>
          )}
        </Tabs>
      </div>
    </div>
  );
};

export default ResourceLibrary;
