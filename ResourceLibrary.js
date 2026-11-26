import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API } from '../App';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { toast } from 'sonner';
import { ArrowLeft, BookOpen, Heart, MessageCircle, Users } from 'lucide-react';

const ResourceLibrary = () => {
  const navigate = useNavigate();
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');

  useEffect(() => {
    fetchResources();
  }, []);

  const fetchResources = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/resources`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setResources(response.data);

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

  const createDefaultResources = async () => {
    const defaultResources = [
      {
        title: 'Understanding Ring Theory',
        content: `Ring Theory is a model for providing support during crisis. Imagine concentric circles:\n\n• Inner Circle (Center): The person experiencing crisis\n• Middle Circle: Close family, primary caregivers\n• Outer Circle: Friends, extended family, community\n\nKey Rule: Comfort IN, Dump OUT\n\n- Support flows inward toward the center\n- Stress, venting, and anxiety flow outward\n- Each circle supports those closer to the center\n- Never complain to someone in a circle closer to the center than you\n\nThis ensures the person at the center receives pure support without being burdened by others' emotions.`,
        category: 'ring_theory',
        ring_level: null,
        resource_type: 'educational'
      },
      {
        title: 'How to Support Without Advice',
        content: `Supporting someone doesn't mean fixing their problems. Here's how to help:\n\n1. Listen Actively\n   - Give full attention\n   - Don't interrupt\n   - Acknowledge their feelings\n\n2. Validate Emotions\n   - "That sounds really hard"\n   - "I can understand why you feel that way"\n   - Avoid "at least" statements\n\n3. Offer Specific Help\n   - "Can I bring dinner Tuesday?"\n   - "I'm free to drive you to appointments"\n   - Concrete actions, not vague offers\n\n4. Follow Their Lead\n   - Ask what they need\n   - Respect boundaries\n   - Don't assume you know best\n\nRemember: Presence matters more than words.`,
        category: 'communication',
        ring_level: 'middle',
        resource_type: 'practical'
      },
      {
        title: 'Self-Care for Caregivers',
        content: `Taking care of yourself isn't selfish—it's essential. You can't pour from an empty cup.\n\nDaily Practices:\n• Set boundaries on your time and energy\n• Take regular breaks, even if short\n• Maintain your own health appointments\n• Stay connected with your support system\n\nWarning Signs of Burnout:\n- Constant exhaustion\n- Increased irritability\n- Feeling resentful\n- Neglecting your own needs\n\nWhat Helps:\n1. Accept help from outer circles\n2. Take guilt-free breaks\n3. Join a caregiver support group\n4. Practice saying no\n5. Seek professional support if needed\n\nYou're doing important work. Your wellbeing matters.`,
        category: 'self_care',
        ring_level: 'middle',
        resource_type: 'practical'
      },
      {
        title: 'Being Part of the Outer Circle',
        content: `The outer circle plays a vital support role. Here's how to help effectively:\n\n1. Offer Specific, Practical Help\n   - "I'll drop off groceries Saturday"\n   - "Can I mow the lawn this week?"\n   - Don't wait to be asked\n\n2. Check In Regularly\n   - Brief messages of support\n   - "Thinking of you"\n   - No response needed\n\n3. Support the Supporters\n   - Middle circle needs support too\n   - Give primary caregivers breaks\n   - Listen to their stress\n\n4. What NOT to Do\n   - Don't ask for updates constantly\n   - Don't share opinions about treatment\n   - Don't make it about you\n   - Don't disappear\n\nYour consistent, quiet support matters more than you know.`,
        category: 'ring_theory',
        ring_level: 'outer',
        resource_type: 'practical'
      },
      {
        title: 'Effective Communication in Crisis',
        content: `Clear communication reduces stress for everyone. Follow these guidelines:\n\n1. For Inner Circle:\n   - Express needs directly\n   - It's okay to say "I need space"\n   - You don't owe explanations\n   - Set boundaries guilt-free\n\n2. For Middle Circle:\n   - Be the information hub\n   - Give regular updates\n   - Coordinate helpers\n   - Protect inner circle's energy\n\n3. For Outer Circle:\n   - Ask middle circle for updates\n   - Offer specific help\n   - Respect response times\n   - Be patient and available\n\nUniversal Guidelines:\n• Text before calling\n• Be specific in offers\n• Accept "no" gracefully\n• Follow through on commitments`,
        category: 'communication',
        ring_level: null,
        resource_type: 'practical'
      },
      {
        title: 'Managing Difficult Emotions',
        content: `Crisis brings up complex feelings. All emotions are valid.\n\nCommon Emotions:\n• Fear and anxiety\n• Anger and frustration\n• Guilt and helplessness\n• Grief and sadness\n• Hope and gratitude\n\nHealthy Processing:\n1. Acknowledge feelings without judgment\n2. Share with appropriate circles (remember: dump OUT)\n3. Physical activity helps release stress\n4. Journaling or reflection\n5. Professional support when needed\n\nFor Inner Circle:\n- You're allowed to feel everything\n- Bad days don't mean you're not coping\n- Ask for what you need\n\nFor Caregivers:\n- Your feelings matter too\n- Find outlets in outer circles\n- Self-compassion is crucial\n\nEmotions aren't problems to fix—they're information to honor.`,
        category: 'self_care',
        ring_level: null,
        resource_type: 'educational'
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

  const filteredResources = selectedCategory === 'all'
    ? resources
    : selectedCategory === 'educational' || selectedCategory === 'practical'
    ? resources.filter(r => r.resource_type === selectedCategory)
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
        return 'from-gray-500 to-gray-600';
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
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Category Tabs */}
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="space-y-6">
          <TabsList className="grid w-full grid-cols-6 max-w-3xl">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="educational">Educational</TabsTrigger>
            <TabsTrigger value="practical">Practical</TabsTrigger>
            <TabsTrigger value="ring_theory">Ring Theory</TabsTrigger>
            <TabsTrigger value="communication">Communication</TabsTrigger>
            <TabsTrigger value="self_care">Self-Care</TabsTrigger>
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