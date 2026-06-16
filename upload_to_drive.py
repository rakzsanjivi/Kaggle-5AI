import os.path
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
from googleapiclient.http import MediaFileUpload

# Scopes define the level of access requested. 'drive.file' allows uploading and creating files.
SCOPES = ['https://www.googleapis.com/auth/drive.file']

def upload_file_to_drive(local_file_path, drive_file_name, mime_type='text/plain'):
    """
    Authenticates with Google Drive and uploads a file.
    """
    creds = None
    # token.json stores access and refresh tokens, created automatically on first run
    if os.path.exists('token.json'):
        creds = Credentials.from_authorized_user_file('token.json', SCOPES)
        
    # If no valid credentials, prompt user to log in
    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            creds.refresh(Request())
        else:
            if not os.path.exists('credentials.json'):
                raise FileNotFoundError(
                    "Missing 'credentials.json'! Please download your OAuth 2.0 client credentials "
                    "from Google Cloud Console (APIs & Services > Credentials) and place it in the root directory."
                )
            flow = InstalledAppFlow.from_client_secrets_file('credentials.json', SCOPES)
            creds = flow.run_local_server(port=0)
            
        # Save credentials
        with open('token.json', 'w') as token:
            token.write(creds.to_json())

    try:
        # Build Drive Service
        service = build('drive', 'v3', credentials=creds)
        
        file_metadata = {'name': drive_file_name}
        media = MediaFileUpload(local_file_path, mimetype=mime_type, resumable=True)
        
        print(f"Uploading '{local_file_path}' to Google Drive as '{drive_file_name}'...")
        file = service.files().create(
            body=file_metadata, 
            media_body=media, 
            fields='id'
        ).execute()
        
        file_id = file.get('id')
        print(f"Upload completed successfully! File ID: {file_id}")
        return file_id
        
    except HttpError as error:
        print(f"An API error occurred: {error}")
        return None

if __name__ == '__main__':
    # Example usage: upload local news.txt
    local_path = os.path.join('Documents', 'news.txt')
    if os.path.exists(local_path):
        upload_file_to_drive(local_path, 'BigQuery_News_Backup.txt')
    else:
        print(f"Local file '{local_path}' not found to perform test upload.")
