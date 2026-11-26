#!/usr/bin/env python3

import requests
import json
import sys
from datetime import datetime
import time

class CareCircleAPITester:
    def __init__(self, base_url="http://127.0.0.1:8000/api"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.circle_id = None
        self.member_id = None
        self.task_id = None
        self.post_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            status = "✅ PASS"
        else:
            status = "❌ FAIL"
        
        result = f"{status} - {name}"
        if details:
            result += f" | {details}"
        
        print(result)
        self.test_results.append({
            "name": name,
            "success": success,
            "details": details
        })
        return success

    def make_request(self, method, endpoint, data=None, expected_status=200):
        """Make HTTP request with proper headers"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            return success, response.json() if success else {}, response.status_code

        except Exception as e:
            return False, {}, f"Error: {str(e)}"

    def test_root_endpoint(self):
        """Test root API endpoint"""
        success, response, status = self.make_request('GET', '')
        return self.log_test("Root endpoint", success, f"Status: {status}")

    def test_signup_patient(self):
        """Test patient signup"""
        timestamp = int(time.time())
        signup_data = {
            "email": f"patient_{timestamp}@test.com",
            "password": "TestPass123!",
            "name": f"Test Patient {timestamp}",
            "role": "patient"
        }
        
        success, response, status = self.make_request('POST', 'auth/signup', signup_data)
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            return self.log_test("Patient signup", True, f"User ID: {self.user_id}")
        else:
            return self.log_test("Patient signup", False, f"Status: {status}")

    def test_login(self):
        """Test login with existing credentials"""
        # First create a user to login with
        timestamp = int(time.time())
        signup_data = {
            "email": f"login_test_{timestamp}@test.com",
            "password": "TestPass123!",
            "name": f"Login Test {timestamp}",
            "role": "care_partner"
        }
        
        # Create user
        success, response, status = self.make_request('POST', 'auth/signup', signup_data)
        if not success:
            return self.log_test("Login test setup", False, "Failed to create test user")
        
        # Now test login
        login_data = {
            "email": signup_data["email"],
            "password": signup_data["password"]
        }
        
        success, response, status = self.make_request('POST', 'auth/login', login_data)
        if success and 'token' in response:
            return self.log_test("User login", True, f"Role: {response['user']['role']}")
        else:
            return self.log_test("User login", False, f"Status: {status}")

    def test_get_me(self):
        """Test get current user"""
        if not self.token:
            return self.log_test("Get current user", False, "No token available")
        
        success, response, status = self.make_request('GET', 'auth/me')
        if success and 'id' in response:
            return self.log_test("Get current user", True, f"Name: {response.get('name')}")
        else:
            return self.log_test("Get current user", False, f"Status: {status}")

    def test_create_circle(self):
        """Test circle creation"""
        if not self.token:
            return self.log_test("Create circle", False, "No token available")
        
        circle_data = {
            "name": f"Test Circle {int(time.time())}",
            "description": "A test care circle for Ring Theory testing"
        }
        
        success, response, status = self.make_request('POST', 'circles', circle_data, 200)
        if success and 'id' in response:
            self.circle_id = response['id']
            return self.log_test("Create circle", True, f"Circle ID: {self.circle_id}")
        else:
            return self.log_test("Create circle", False, f"Status: {status}")

    def test_get_circles(self):
        """Test get user circles"""
        if not self.token:
            return self.log_test("Get circles", False, "No token available")
        
        success, response, status = self.make_request('GET', 'circles')
        if success and isinstance(response, list):
            return self.log_test("Get circles", True, f"Found {len(response)} circles")
        else:
            return self.log_test("Get circles", False, f"Status: {status}")

    def test_get_circle_detail(self):
        """Test get specific circle"""
        if not self.token or not self.circle_id:
            return self.log_test("Get circle detail", False, "No token or circle ID")
        
        success, response, status = self.make_request('GET', f'circles/{self.circle_id}')
        if success and 'id' in response:
            return self.log_test("Get circle detail", True, f"Name: {response.get('name')}")
        else:
            return self.log_test("Get circle detail", False, f"Status: {status}")

    def test_add_member(self):
        """Test adding member to circle"""
        if not self.token or not self.circle_id:
            return self.log_test("Add member", False, "No token or circle ID")
        
        # First create a user to add as member
        timestamp = int(time.time())
        member_signup = {
            "email": f"member_{timestamp}@test.com",
            "password": "TestPass123!",
            "name": f"Test Member {timestamp}",
            "role": "care_partner"
        }
        
        success, response, status = self.make_request('POST', 'auth/signup', member_signup)
        if not success:
            return self.log_test("Add member setup", False, "Failed to create member user")
        
        # Add member to circle
        member_data = {
            "circle_id": self.circle_id,
            "user_email": member_signup["email"],
            "ring_level": "middle"
        }
        
        success, response, status = self.make_request('POST', 'members', member_data)
        if success and 'id' in response:
            self.member_id = response['id']
            return self.log_test("Add member", True, f"Ring level: {response.get('ring_level')}")
        else:
            return self.log_test("Add member", False, f"Status: {status}")

    def test_get_circle_members(self):
        """Test get circle members"""
        if not self.token or not self.circle_id:
            return self.log_test("Get circle members", False, "No token or circle ID")
        
        success, response, status = self.make_request('GET', f'circles/{self.circle_id}/members')
        if success and isinstance(response, list):
            return self.log_test("Get circle members", True, f"Found {len(response)} members")
        else:
            return self.log_test("Get circle members", False, f"Status: {status}")

    def test_create_post(self):
        """Test creating a post"""
        if not self.token or not self.circle_id:
            return self.log_test("Create post", False, "No token or circle ID")
        
        post_data = {
            "circle_id": self.circle_id,
            "content": "This is a test post for Ring Theory validation",
            "post_type": "update"
        }
        
        success, response, status = self.make_request('POST', 'posts', post_data)
        if success and 'id' in response:
            self.post_id = response['id']
            return self.log_test("Create post", True, f"Post type: {response.get('post_type')}")
        else:
            return self.log_test("Create post", False, f"Status: {status}")

    def test_get_circle_posts(self):
        """Test get circle posts"""
        if not self.token or not self.circle_id:
            return self.log_test("Get circle posts", False, "No token or circle ID")
        
        success, response, status = self.make_request('GET', f'circles/{self.circle_id}/posts')
        if success and isinstance(response, list):
            return self.log_test("Get circle posts", True, f"Found {len(response)} posts")
        else:
            return self.log_test("Get circle posts", False, f"Status: {status}")

    def test_create_task(self):
        """Test creating a task"""
        if not self.token or not self.circle_id:
            return self.log_test("Create task", False, "No token or circle ID")
        
        task_data = {
            "circle_id": self.circle_id,
            "title": "Test Task - Pick up medication",
            "description": "This is a test task for care coordination",
            "due_date": "2025-01-15"
        }
        
        success, response, status = self.make_request('POST', 'tasks', task_data)
        if success and 'id' in response:
            self.task_id = response['id']
            return self.log_test("Create task", True, f"Status: {response.get('status')}")
        else:
            return self.log_test("Create task", False, f"Status: {status}")

    def test_get_circle_tasks(self):
        """Test get circle tasks"""
        if not self.token or not self.circle_id:
            return self.log_test("Get circle tasks", False, "No token or circle ID")
        
        success, response, status = self.make_request('GET', f'circles/{self.circle_id}/tasks')
        if success and isinstance(response, list):
            return self.log_test("Get circle tasks", True, f"Found {len(response)} tasks")
        else:
            return self.log_test("Get circle tasks", False, f"Status: {status}")

    def test_update_task(self):
        """Test updating task status"""
        if not self.token or not self.task_id:
            return self.log_test("Update task", False, "No token or task ID")
        
        update_data = {"status": "completed"}
        
        success, response, status = self.make_request('PUT', f'tasks/{self.task_id}', update_data)
        if success:
            return self.log_test("Update task", True, "Task marked as completed")
        else:
            return self.log_test("Update task", False, f"Status: {status}")

    def test_care_pulse(self):
        """Test care pulse submission"""
        if not self.token or not self.circle_id:
            return self.log_test("Care pulse", False, "No token or circle ID")
        
        pulse_data = {
            "circle_id": self.circle_id,
            "mood": 4,
            "note": "Feeling good today, thanks to my support circle!"
        }
        
        success, response, status = self.make_request('POST', 'care-pulse', pulse_data)
        if success and 'id' in response:
            return self.log_test("Care pulse", True, f"Mood: {response.get('mood')}/5")
        else:
            return self.log_test("Care pulse", False, f"Status: {status}")

    def test_get_care_pulse(self):
        """Test get care pulse data"""
        if not self.token or not self.circle_id:
            return self.log_test("Get care pulse", False, "No token or circle ID")
        
        success, response, status = self.make_request('GET', f'circles/{self.circle_id}/care-pulse')
        if success and isinstance(response, list):
            return self.log_test("Get care pulse", True, f"Found {len(response)} pulse entries")
        else:
            return self.log_test("Get care pulse", False, f"Status: {status}")

    def test_ai_suggestions(self):
        """Test AI suggestions endpoint"""
        if not self.token:
            return self.log_test("AI suggestions", False, "No token available")
        
        suggestion_data = {
            "context": "Patient feeling anxious about upcoming appointment. Has strong support circle.",
            "ring_level": "inner",
            "type": "care_suggestion"
        }
        
        success, response, status = self.make_request('POST', 'ai/suggestions', suggestion_data)
        if success and 'suggestions' in response:
            return self.log_test("AI suggestions", True, "Generated Ring Theory suggestions")
        else:
            return self.log_test("AI suggestions", False, f"Status: {status}")

    def test_notifications(self):
        """Test notifications endpoint"""
        if not self.token:
            return self.log_test("Get notifications", False, "No token available")
        
        success, response, status = self.make_request('GET', 'notifications')
        if success and isinstance(response, list):
            return self.log_test("Get notifications", True, f"Found {len(response)} notifications")
        else:
            return self.log_test("Get notifications", False, f"Status: {status}")

    def test_resources(self):
        """Test resources endpoint"""
        success, response, status = self.make_request('GET', 'resources')
        if success and isinstance(response, list):
            return self.log_test("Get resources", True, f"Found {len(response)} resources")
        else:
            return self.log_test("Get resources", False, f"Status: {status}")

    def test_reflections(self):
        """Test reflections endpoint"""
        if not self.token:
            return self.log_test("Reflections", False, "No token available")
        
        # Create reflection
        reflection_data = {
            "circle_id": self.circle_id,
            "content": "Today I'm grateful for my support circle. Ring Theory helps me understand boundaries.",
            "is_private": True
        }
        
        success, response, status = self.make_request('POST', 'reflections', reflection_data)
        if success and 'id' in response:
            # Get reflections
            success2, response2, status2 = self.make_request('GET', 'reflections')
            if success2 and isinstance(response2, list):
                return self.log_test("Reflections", True, f"Created and retrieved {len(response2)} reflections")
            else:
                return self.log_test("Reflections", False, f"Failed to get reflections: {status2}")
        else:
            return self.log_test("Reflections", False, f"Failed to create reflection: {status}")

    def run_all_tests(self):
        """Run comprehensive API test suite"""
        print("🧪 Starting Care Circle API Test Suite")
        print("=" * 50)
        
        # Authentication tests
        print("\n📝 Authentication Tests:")
        self.test_root_endpoint()
        self.test_signup_patient()
        self.test_login()
        self.test_get_me()
        
        # Circle management tests
        print("\n🔵 Circle Management Tests:")
        self.test_create_circle()
        self.test_get_circles()
        self.test_get_circle_detail()
        
        # Member management tests
        print("\n👥 Member Management Tests:")
        self.test_add_member()
        self.test_get_circle_members()
        
        # Feed and posts tests
        print("\n📢 Feed & Posts Tests:")
        self.test_create_post()
        self.test_get_circle_posts()
        
        # Task management tests
        print("\n✅ Task Management Tests:")
        self.test_create_task()
        self.test_get_circle_tasks()
        self.test_update_task()
        
        # Care pulse tests
        print("\n💗 Care Pulse Tests:")
        self.test_care_pulse()
        self.test_get_care_pulse()
        
        # AI and other features
        print("\n🤖 AI & Features Tests:")
        self.test_ai_suggestions()
        self.test_notifications()
        self.test_resources()
        self.test_reflections()
        
        # Print summary
        print("\n" + "=" * 50)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        print(f"✨ Success Rate: {success_rate:.1f}%")
        
        if self.tests_passed < self.tests_run:
            print("\n❌ Failed Tests:")
            for result in self.test_results:
                if not result['success']:
                    print(f"   • {result['name']}: {result['details']}")
        
        return self.tests_passed == self.tests_run

def main():
    tester = CareCircleAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())