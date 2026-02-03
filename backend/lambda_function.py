import json
import boto3
import os

# Initialize Bedrock client
bedrock = boto3.client(
    service_name='bedrock-runtime', 
    region_name=os.environ.get('AWS_REGION', 'us-east-1')
)

def lambda_handler(event, context):
    try:
        # Parse input
        body = json.loads(event.get('body', '{}'))
        text_to_translate = body.get('text', '')
        tone = body.get('tone', '5th_grade')  # Options: '5th_grade', 'high_school', 'professional'
        language = body.get('language', 'en')  # Options: 'en', 'es', 'zh'
        
        if not text_to_translate:
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({'error': 'No text provided'})
            }

        # Tone descriptions
        tone_descriptions = {
            '5th_grade': '5th Grade Analogy: Use simple stories, analogies, and everyday language. Explain concepts like you would to a child.',
            'high_school': 'High School Simple: Use clear, direct language without fluff. Be straightforward and easy to understand.',
            'professional': 'Professional Executive: Use polished, high-level summaries suitable for C-suite clients. Maintain sophistication while ensuring clarity.'
        }
        
        # Language names
        language_names = {
            'en': 'English',
            'es': 'Spanish',
            'zh': 'Mandarin Chinese'
        }
        
        tone_desc = tone_descriptions.get(tone, tone_descriptions['5th_grade'])
        lang_name = language_names.get(language, 'English')

        # System prompt for Claude (v9.0 Context-Aware)
        system_prompt = f"""You are an expert financial compliance officer and pedagogical assistant for LPL Financial advisors.
Your Goal:
1. Audit the text for compliance violations (FINRA Rule 2210, Reg BI). Look for "Guarantees", "Promissory statements", "Absolutes" (e.g., "Risk-free"), or "Misleading claims".
2. Identified Jargon: Find ALL technical financial terms in the text.
3. Rewriting: Provide a cohesive explanation of the entire paragraph's message in {lang_name}, ensuring technical terms are explained in context.
4. Tone: {tone_desc}

Output Format: Return EXACTLY a JSON object with three keys:
1. "compliance_flags": A list of strings describing any violations found.
2. "detected_terms": A list of the jargon keywords you identified (e.g., ["Liquidity", "Volatility", "Fixed Income"]).
3. "translation": A unified explanation of the entire message in {lang_name}, following the {tone_desc} style.

Example Output:
{{
  "compliance_flags": ["Promissory statement: 'guaranteed'"],
  "detected_terms": ["Liquidity", "Rebalancing"],
  "translation": "We are making sure you can get to your cash easily..."
}}"""

        # User message
        user_message = f'Please analyze this text: "{text_to_translate}"'

        # Bedrock Payload for Claude 3+ (Messages API format)
        payload = {
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": 500,
            "temperature": 0.0,
            "system": system_prompt,
            "messages": [
                {
                    "role": "user",
                    "content": user_message
                }
            ]
        }

        # Invoke Model - Standard Claude 3 Sonnet (Highly available)
        response = bedrock.invoke_model(
            modelId='anthropic.claude-3-sonnet-20240229-v1:0',
            contentType='application/json',
            accept='application/json',
            body=json.dumps(payload)
        )

        # Parse Response - Claude 3+ format
        response_body = json.loads(response['body'].read())
        # Claude 3+ returns: {"content": [{"type": "text", "text": "..."}]}
        completion = response_body.get('content', [{}])[0].get('text', '').strip()
        
        # Helper to extract JSON from the completion
        try:
             # Strip potential markdown formatting (Keeping this fix as it is critical for stability)
            completion = completion.replace("```json", "").replace("```", "").strip()

            start_idx = completion.find('{')
            end_idx = completion.rfind('}') + 1
            if start_idx != -1 and end_idx != -1:
                json_str = completion[start_idx:end_idx]
                result_json = json.loads(json_str)
            else:
                result_json = {"compliance_flags": [], "translation": completion}
        except Exception as e:
            print(f"JSON Parse Error: {str(e)}")
            result_json = {"compliance_flags": [], "translation": completion}

        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps(result_json)
        }

    except Exception as e:
        print(f"Error: {str(e)}")
        return {
            'statusCode': 500,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'translation': f"Backend Error: {str(e)}",
                'compliance_flags': ["ERROR: Check Bedrock Permissions/Quota"],
                'details': str(e)
            })
        }
