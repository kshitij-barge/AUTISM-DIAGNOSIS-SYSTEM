import requests
import os

# 1. URL of your Flask Server
url = 'http://127.0.0.1:5000/predict'

# 2. Find a real brain scan file to test
# We search your data folder for the first .1D file we can find
data_root = os.path.join(os.getcwd(), 'data')
test_file_path = None

for root, dirs, files in os.walk(data_root):
    for file in files:
        if file.endswith('.1D'):
            test_file_path = os.path.join(root, file)
            break
    if test_file_path:
        break

if not test_file_path:
    print("Error: Could not find any .1D files in the data folder.")
    exit()

print(f"Testing with file: {os.path.basename(test_file_path)}")

# 3. Send the file to the Server (POST Request)
try:
    with open(test_file_path, 'rb') as f:
        files = {'file': f}
        response = requests.post(url, files=files)
    
    # 4. Print the Result
    print("\n--- SERVER RESPONSE ---")
    print(f"Status Code: {response.status_code}")
    print("JSON Body:", response.json())
    
except Exception as e:
    print(f"Connection Failed: {e}")
    print("Make sure your other terminal (app.py) is still running!")