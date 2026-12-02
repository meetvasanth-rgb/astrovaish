import os

from sarvamai import SarvamAI


client = SarvamAI(api_subscription_key=os.environ["SARVAM_API_KEY"])
response = client.chat.completions(
    model="sarvam-105b-conversations",
    messages=[
        {"role": "user", "content": "Reply with one short welcoming sentence."}
    ],
)

print(response.choices[0].message.content)
