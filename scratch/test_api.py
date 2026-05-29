import urllib.request
import json

BASE_URL = "http://127.0.0.1:5000"

def test_post_success():
    print("Testing POST /api/profile with valid data...")
    payload = {
        "name": "Sarah Connor",
        "role": "Lead Architect",
        "location": "Los Angeles, CA",
        "image_url": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
        "bio": "Protecting the future, one line of code at a time."
    }
    
    req = urllib.request.Request(
        f"{BASE_URL}/api/profile",
        data=json.dumps(payload).encode('utf-8'),
        headers={'Content-Type': 'application/json'},
        method='POST'
    )
    
    try:
        with urllib.request.urlopen(req) as res:
            data = json.loads(res.read().decode('utf-8'))
            print("Status:", res.status)
            print("Response:", json.dumps(data, indent=2))
            assert res.status == 201
            assert data["status"] == "success"
            assert data["data"]["name"] == "Sarah Connor"
            print("SUCCESS: Valid POST test passed.\n")
    except Exception as e:
        print("FAIL: Valid POST test failed:", e)

def test_post_invalid():
    print("Testing POST /api/profile with invalid data (bad URL, missing name)...")
    payload = {
        "name": "",
        "role": "Lead Architect",
        "location": "Los Angeles, CA",
        "image_url": "not-a-valid-url",
        "bio": "abc"
    }
    
    req = urllib.request.Request(
        f"{BASE_URL}/api/profile",
        data=json.dumps(payload).encode('utf-8'),
        headers={'Content-Type': 'application/json'},
        method='POST'
    )
    
    try:
        with urllib.request.urlopen(req) as res:
            print("Unexpected success!", res.status)
    except urllib.error.HTTPError as e:
        data = json.loads(e.read().decode('utf-8'))
        print("Status:", e.code)
        print("Response:", json.dumps(data, indent=2))
        assert e.code == 400
        assert "name" in data["errors"]
        assert "image_url" in data["errors"]
        assert "bio" in data["errors"]
        print("SUCCESS: Invalid POST validation test passed.\n")
    except Exception as e:
        print("FAIL: Invalid POST validation test failed:", e)

def test_get_profiles():
    print("Testing GET /api/profiles...")
    req = urllib.request.Request(f"{BASE_URL}/api/profiles", method='GET')
    
    try:
        with urllib.request.urlopen(req) as res:
            data = json.loads(res.read().decode('utf-8'))
            print("Status:", res.status)
            print("Response profile count:", data.get("count", 0))
            assert res.status == 200
            assert data["status"] == "success"
            assert isinstance(data["data"], list)
            print("SUCCESS: GET profiles test passed.\n")
    except Exception as e:
        print("FAIL: GET profiles test failed:", e)

if __name__ == "__main__":
    # Wait for Flask to boot, then run tests
    test_post_success()
    test_post_invalid()
    test_get_profiles()
