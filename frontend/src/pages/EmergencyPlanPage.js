import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API } from '../App';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { toast } from 'sonner';
import { ArrowLeft, AlertTriangle, Phone, Heart, Pill, FileText, MapPin, Plus, X, Save } from 'lucide-react';

const EmergencyPlanPage = () => {
  const { circleId } = useParams();
  const navigate = useNavigate();
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [hasAccess, setHasAccess] = useState(false);
  const [formData, setFormData] = useState({
    emergency_contacts: [],
    medical_conditions: '',
    allergies: '',
    current_medications: '',
    insurance_info: '',
    preferred_hospital: '',
    primary_care_doctor: '',
    action_steps: '',
    important_documents: '',
    special_instructions: ''
  });

  useEffect(() => {
    checkAccessAndFetchPlan();
  }, [circleId]);

  const checkAccessAndFetchPlan = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      // Check if user has access (inner or middle circle)
      const membersRes = await axios.get(`${API}/circles/${circleId}/members`, { headers });
      const currentUserId = JSON.parse(atob(token.split('.')[1])).user_id;
      const currentMember = membersRes.data.find(m => m.user_id === currentUserId);

      if (!currentMember || !['inner', 'middle'].includes(currentMember.ring_level)) {
        setHasAccess(false);
        setLoading(false);
        return;
      }

      setHasAccess(true);

      // Try to fetch existing plan
      try {
        const planRes = await axios.get(`${API}/circles/${circleId}/emergency-plan`, { headers });
        setPlan(planRes.data);
        setFormData({
          emergency_contacts: planRes.data.emergency_contacts || [],
          medical_conditions: planRes.data.medical_conditions || '',
          allergies: planRes.data.allergies || '',
          current_medications: planRes.data.current_medications || '',
          insurance_info: planRes.data.insurance_info || '',
          preferred_hospital: planRes.data.preferred_hospital || '',
          primary_care_doctor: planRes.data.primary_care_doctor || '',
          action_steps: planRes.data.action_steps || '',
          important_documents: planRes.data.important_documents || '',
          special_instructions: planRes.data.special_instructions || ''
        });
      } catch (error) {
        if (error.response?.status === 404) {
          // No plan exists yet
          setEditing(true);
        }
      }
    } catch (error) {
      toast.error('Failed to load emergency plan');
    } finally {
      setLoading(false);
    }
  };

  const handleAddContact = () => {
    setFormData({
      ...formData,
      emergency_contacts: [
        ...formData.emergency_contacts,
        { name: '', relationship: '', phone: '', email: '' }
      ]
    });
  };

  const handleRemoveContact = (index) => {
    const newContacts = formData.emergency_contacts.filter((_, i) => i !== index);
    setFormData({ ...formData, emergency_contacts: newContacts });
  };

  const handleContactChange = (index, field, value) => {
    const newContacts = [...formData.emergency_contacts];
    newContacts[index][field] = value;
    setFormData({ ...formData, emergency_contacts: newContacts });
  };

  const handleSave = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      if (plan) {
        // Update existing plan
        await axios.put(`${API}/emergency-plans/${plan.id}`, formData, { headers });
        toast.success('Emergency plan updated!');
      } else {
        // Create new plan
        const response = await axios.post(
          `${API}/emergency-plans`,
          { ...formData, circle_id: circleId },
          { headers }
        );
        setPlan(response.data);
        toast.success('Emergency plan created!');
      }
      setEditing(false);
      checkAccessAndFetchPlan();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to save emergency plan');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-600"></div>
      </div>
    );
  }

  if (!hasAccess) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <Card className="glass border-red-200 max-w-md">
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <AlertTriangle className="w-16 h-16 text-red-500 mx-auto" />
              <h2 className="text-xl font-bold text-gray-900">Access Restricted</h2>
              <p className="text-gray-600">
                Emergency plan information is only accessible to inner and middle circle members.
              </p>
              <Button onClick={() => navigate(`/circles/${circleId}`)} variant="outline">
                Back to Circle
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen" data-testid="emergency-plan-page">
      {/* Header */}
      <div className="glass-dark border-b border-red-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(`/circles/${circleId}`)}
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                  Emergency Plan
                </h1>
                <p className="text-sm text-gray-600">Critical information for emergency situations</p>
              </div>
            </div>

            {!editing && plan && (
              <Button onClick={() => setEditing(true)} className="btn-primary" data-testid="edit-plan-btn">
                Edit Plan
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Warning Banner */}
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-red-900">Confidential Information</p>
            <p className="text-sm text-red-700 mt-1">
              This information is only visible to inner and middle circle members. Keep it up to date and accurate.
            </p>
          </div>
        </div>

        {editing ? (
          <div className="space-y-6">
            {/* Emergency Contacts */}
            <Card className="glass border-none shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Phone className="w-5 h-5 text-red-600" />
                  Emergency Contacts
                </CardTitle>
                <CardDescription>People to contact in case of emergency</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {formData.emergency_contacts.map((contact, index) => (
                  <div key={index} className="bg-white/60 rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium text-gray-900">Contact {index + 1}</h4>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemoveContact(index)}
                        data-testid={`remove-contact-${index}`}
                      >
                        <X className="w-4 h-4 text-red-600" />
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <Input
                        placeholder="Name"
                        value={contact.name}
                        onChange={(e) => handleContactChange(index, 'name', e.target.value)}
                        data-testid={`contact-name-${index}`}
                      />
                      <Input
                        placeholder="Relationship"
                        value={contact.relationship}
                        onChange={(e) => handleContactChange(index, 'relationship', e.target.value)}
                        data-testid={`contact-relationship-${index}`}
                      />
                      <Input
                        placeholder="Phone"
                        type="tel"
                        value={contact.phone}
                        onChange={(e) => handleContactChange(index, 'phone', e.target.value)}
                        data-testid={`contact-phone-${index}`}
                      />
                      <Input
                        placeholder="Email (optional)"
                        type="email"
                        value={contact.email}
                        onChange={(e) => handleContactChange(index, 'email', e.target.value)}
                        data-testid={`contact-email-${index}`}
                      />
                    </div>
                  </div>
                ))}
                <Button
                  variant="outline"
                  onClick={handleAddContact}
                  className="w-full"
                  data-testid="add-contact-btn"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Emergency Contact
                </Button>
              </CardContent>
            </Card>

            {/* Medical Information */}
            <Card className="glass border-none shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="w-5 h-5 text-red-600" />
                  Medical Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="medical-conditions">Medical Conditions</Label>
                  <Textarea
                    id="medical-conditions"
                    placeholder="List any chronic conditions, disabilities, or ongoing health issues"
                    value={formData.medical_conditions}
                    onChange={(e) => setFormData({ ...formData, medical_conditions: e.target.value })}
                    data-testid="medical-conditions-input"
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="allergies">Allergies</Label>
                  <Textarea
                    id="allergies"
                    placeholder="Medication allergies, food allergies, etc."
                    value={formData.allergies}
                    onChange={(e) => setFormData({ ...formData, allergies: e.target.value })}
                    data-testid="allergies-input"
                    rows={2}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="medications">Current Medications</Label>
                  <Textarea
                    id="medications"
                    placeholder="List all current medications with dosages"
                    value={formData.current_medications}
                    onChange={(e) => setFormData({ ...formData, current_medications: e.target.value })}
                    data-testid="medications-input"
                    rows={3}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Healthcare Information */}
            <Card className="glass border-none shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-red-600" />
                  Healthcare Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="insurance">Insurance Information</Label>
                  <Textarea
                    id="insurance"
                    placeholder="Insurance provider, policy number, contact info"
                    value={formData.insurance_info}
                    onChange={(e) => setFormData({ ...formData, insurance_info: e.target.value })}
                    data-testid="insurance-input"
                    rows={2}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="hospital">Preferred Hospital</Label>
                  <Input
                    id="hospital"
                    placeholder="Hospital name and address"
                    value={formData.preferred_hospital}
                    onChange={(e) => setFormData({ ...formData, preferred_hospital: e.target.value })}
                    data-testid="hospital-input"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="doctor">Primary Care Doctor</Label>
                  <Input
                    id="doctor"
                    placeholder="Doctor name and contact"
                    value={formData.primary_care_doctor}
                    onChange={(e) => setFormData({ ...formData, primary_care_doctor: e.target.value })}
                    data-testid="doctor-input"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Emergency Action Steps */}
            <Card className="glass border-none shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-red-600" />
                  Emergency Action Plan
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="action-steps">Step-by-Step Emergency Response</Label>
                  <Textarea
                    id="action-steps"
                    placeholder="What to do in an emergency (call 911, who to contact, where to find information, etc.)"
                    value={formData.action_steps}
                    onChange={(e) => setFormData({ ...formData, action_steps: e.target.value })}
                    data-testid="action-steps-input"
                    rows={4}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="documents">Important Documents Location</Label>
                  <Textarea
                    id="documents"
                    placeholder="Where to find insurance cards, advance directives, power of attorney, etc."
                    value={formData.important_documents}
                    onChange={(e) => setFormData({ ...formData, important_documents: e.target.value })}
                    data-testid="documents-input"
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="special-instructions">Special Instructions</Label>
                  <Textarea
                    id="special-instructions"
                    placeholder="Any other critical information (mobility aids, communication needs, pet care, etc.)"
                    value={formData.special_instructions}
                    onChange={(e) => setFormData({ ...formData, special_instructions: e.target.value })}
                    data-testid="special-instructions-input"
                    rows={3}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Save Buttons */}
            <div className="flex gap-3">
              <Button onClick={handleSave} className="flex-1 btn-primary" data-testid="save-plan-btn">
                <Save className="w-4 h-4 mr-2" />
                Save Emergency Plan
              </Button>
              {plan && (
                <Button onClick={() => setEditing(false)} variant="outline" className="flex-1">
                  Cancel
                </Button>
              )}
            </div>
          </div>
        ) : plan ? (
          <div className="space-y-6">
            {/* View Mode */}
            {plan.emergency_contacts && plan.emergency_contacts.length > 0 && (
              <Card className="glass border-none shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Phone className="w-5 h-5 text-red-600" />
                    Emergency Contacts
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {plan.emergency_contacts.map((contact, index) => (
                      <div key={index} className="bg-white/60 rounded-lg p-4" data-testid={`contact-view-${index}`}>
                        <h4 className="font-semibold text-gray-900">{contact.name}</h4>
                        <p className="text-sm text-gray-600">{contact.relationship}</p>
                        <div className="mt-2 space-y-1 text-sm">
                          <p className="text-gray-700">
                            <strong>Phone:</strong> <a href={`tel:${contact.phone}`} className="text-cyan-600 hover:underline">{contact.phone}</a>
                          </p>
                          {contact.email && (
                            <p className="text-gray-700">
                              <strong>Email:</strong> <a href={`mailto:${contact.email}`} className="text-cyan-600 hover:underline">{contact.email}</a>
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            <Card className="glass border-none shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="w-5 h-5 text-red-600" />
                  Medical Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {plan.medical_conditions && (
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">Medical Conditions</h4>
                    <p className="text-gray-700 whitespace-pre-line">{plan.medical_conditions}</p>
                  </div>
                )}
                {plan.allergies && (
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">Allergies</h4>
                    <p className="text-gray-700 whitespace-pre-line">{plan.allergies}</p>
                  </div>
                )}
                {plan.current_medications && (
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">Current Medications</h4>
                    <p className="text-gray-700 whitespace-pre-line">{plan.current_medications}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {(plan.insurance_info || plan.preferred_hospital || plan.primary_care_doctor) && (
              <Card className="glass border-none shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-red-600" />
                    Healthcare Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {plan.insurance_info && (
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-2">Insurance</h4>
                      <p className="text-gray-700 whitespace-pre-line">{plan.insurance_info}</p>
                    </div>
                  )}
                  {plan.preferred_hospital && (
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-2">Preferred Hospital</h4>
                      <p className="text-gray-700">{plan.preferred_hospital}</p>
                    </div>
                  )}
                  {plan.primary_care_doctor && (
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-2">Primary Care Doctor</h4>
                      <p className="text-gray-700">{plan.primary_care_doctor}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {(plan.action_steps || plan.important_documents || plan.special_instructions) && (
              <Card className="glass border-none shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-red-600" />
                    Emergency Action Plan
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {plan.action_steps && (
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-2">Action Steps</h4>
                      <p className="text-gray-700 whitespace-pre-line">{plan.action_steps}</p>
                    </div>
                  )}
                  {plan.important_documents && (
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-2">Important Documents</h4>
                      <p className="text-gray-700 whitespace-pre-line">{plan.important_documents}</p>
                    </div>
                  )}
                  {plan.special_instructions && (
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-2">Special Instructions</h4>
                      <p className="text-gray-700 whitespace-pre-line">{plan.special_instructions}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            <p className="text-xs text-gray-500 text-center">
              Last updated: {new Date(plan.updated_at).toLocaleString()}
            </p>
          </div>
        ) : (
          <Card className="glass border-none shadow-lg">
            <CardContent className="py-12 text-center">
              <AlertTriangle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-gray-900 mb-2">No Emergency Plan Yet</h3>
              <p className="text-gray-600 mb-6 max-w-md mx-auto">
                Create an emergency plan to ensure everyone knows what to do in a crisis
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default EmergencyPlanPage;
