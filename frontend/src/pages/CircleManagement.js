import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API } from '../App';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { toast } from 'sonner';
import { ArrowLeft, Plus, Users, Heart } from 'lucide-react';

const CircleManagement = () => {
  const navigate = useNavigate();
  const [circles, setCircles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newCircle, setNewCircle] = useState({
    name: '',
    description: ''
  });

  useEffect(() => {
    fetchCircles();
  }, []);

  const fetchCircles = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/circles`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCircles(response.data);
    } catch (error) {
      toast.error('Failed to fetch circles');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCircle = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${API}/circles`,
        newCircle,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Circle created successfully!');
      setCircles([...circles, response.data]);
      setNewCircle({ name: '', description: '' });
      setCreateDialogOpen(false);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create circle');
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
    <div className="min-h-screen" data-testid="circle-management">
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
              <h1 className="text-2xl font-bold text-gray-900">My Circles</h1>
            </div>

            <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="btn-primary" data-testid="create-new-circle-btn">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Circle
                </Button>
              </DialogTrigger>
              <DialogContent className="glass">
                <DialogHeader>
                  <DialogTitle>Create New Circle</DialogTitle>
                  <DialogDescription>
                    Create a support circle for your care journey
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleCreateCircle} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="circle-name">Circle Name</Label>
                    <Input
                      id="circle-name"
                      data-testid="circle-name-input"
                      placeholder="e.g., Sarah's Care Circle"
                      value={newCircle.name}
                      onChange={(e) => setNewCircle({ ...newCircle, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="circle-description">Description (Optional)</Label>
                    <Textarea
                      id="circle-description"
                      data-testid="circle-description-input"
                      placeholder="Brief description of this circle"
                      value={newCircle.description}
                      onChange={(e) => setNewCircle({ ...newCircle, description: e.target.value })}
                      className="resize-none"
                    />
                  </div>
                  <Button type="submit" className="w-full btn-primary" data-testid="submit-circle-btn">
                    Create Circle
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {circles.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {circles.map((circle) => (
              <Card
                key={circle.id}
                className="glass border-none shadow-lg hover:shadow-xl transition-all cursor-pointer group"
                onClick={() => navigate(`/circles/${circle.id}`)}
                data-testid={`circle-card-${circle.id}`}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-xl group-hover:text-cyan-600 transition-colors">
                        {circle.name}
                      </CardTitle>
                      {circle.description && (
                        <CardDescription className="mt-2">
                          {circle.description}
                        </CardDescription>
                      )}
                    </div>
                    <div className="w-12 h-12 bg-gradient-to-r from-cyan-500 to-emerald-500 rounded-full flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                      <Users className="w-6 h-6 text-white" />
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Heart className="w-4 h-4" />
                    <span>Created {new Date(circle.created_at).toLocaleDateString()}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="bg-gradient-to-r from-cyan-500 to-emerald-500 rounded-full p-6 mb-6">
              <Users className="w-16 h-16 text-white" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-2">No Circles Yet</h3>
            <p className="text-gray-600 mb-6 max-w-md text-center">
              Create your first care circle to start building your support network
            </p>
            <Button
              onClick={() => setCreateDialogOpen(true)}
              className="btn-primary"
              data-testid="create-first-circle-btn"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Your First Circle
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default CircleManagement;