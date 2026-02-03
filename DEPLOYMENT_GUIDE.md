# Deployment Guide: Advisor to Client Translation (AWS)

This guide will help you deploy the Python backend to your **AWS Event Engine** account so the extension can talk to real AI (Amazon Bedrock).

## Prerequisites
- Access to the AWS Console (via your Event Engine).
- **Amazon Bedrock** enabled in `us-east-1` (or your preferred region).
    - *Note: Ensure you have requested access to `Anthropic Claude v2` inside the Bedrock Model Access settings.*

## Step 1: Create the Lambda Function
1.  Go to the **AWS Lambda** Console.
2.  Click **Create function**.
3.  Select **Author from scratch**.
4.  **Name**: `LPL-Advisor-Backend`
5.  **Runtime**: `Python 3.11` (or newer).
6.  **Architecture**: `x86_64` (default).
7.  Click **Create function**.

## Step 2: Add Code
1.  In the **Code Source** editor, double-click `lambda_function.py`.
2.  Delete the default code.
3.  Copy and Paste the full content of the local file: `backend/lambda_function.py`.
    - *(You can find this in your project folder)*.
4.  Click **Deploy** (Grey button) to save changes.

## Step 3: Grant Permissions (IAM)
The function needs permission to call Bedrock.
1.  Go to the **Configuration** tab -> **Permissions**.
2.  Click the **Role name** link (e.g., `LPL-Advisor-Backend-role-...`) to open IAM.
3.  Click **Add permissions** -> **Create inline policy**.
4.  Select **JSON** tab and paste this policy:
    ```json
    {
        "Version": "2012-10-17",
        "Statement": [
            {
                "Effect": "Allow",
                "Action": "bedrock:InvokeModel",
                "Resource": "*"
            }
        ]
    }
    ```
5.  Click **Next**, name it `BedrockAccess`, and click **Create policy**.

## Step 4: Enable Public Access (Function URL)
For this internal prototype, we will use a public Function URL.
1.  Go back to the Lambda **Configuration** tab -> **Function URL** (side menu).
2.  Click **Create function URL**.
3.  **Auth type**: `NONE` (Public).
4.  **CORS**: Check **Configure cross-origin resource sharing (CORS)**.
    - **Allow origin**: `*`
    - **Allow methods**: `POST`
    - **Allow headers**: `content-type`
5.  Click **Save**.
6.  **Copy the Function URL** (it looks like `https://...lambda-url.us-east-1.on.aws/`).

## Step 5: Connect Extension
1.  Open your local file: `src/services/aiService.js`.
2.  Paste your Function URL into the variable at the top:
    ```javascript
    const API_URL = "https://your-new-url.lambda-url.us-east-1.on.aws/";
    ```
3.  In your terminal, run: `npm run build`.

## Step 6: Reload & Test
1.  Go to `chrome://extensions`.
2.  Click the **Refresh** (Update) icon on your unpacked "Advisor to Client" extension.
3.  Test it on a page! Type "Guaranteed returns" to test the new Compliance Guard powered by Bedrock.
