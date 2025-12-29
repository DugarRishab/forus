#!/bin/bash

# Generate VAPID keys for Web Push notifications
# Run this script once to generate keys, then add them to your .env file

echo "🔑 Generating VAPID keys for Web Push..."
echo ""

# Check if web-push is available
if ! command -v npx &> /dev/null; then
    echo "Error: npx not found. Please install Node.js first."
    exit 1
fi

# Generate keys
KEYS=$(npx web-push generate-vapid-keys --json 2>/dev/null)

if [ $? -ne 0 ]; then
    echo "Installing web-push..."
    npm install -g web-push
    KEYS=$(npx web-push generate-vapid-keys --json)
fi

# Extract keys using node
PUBLIC_KEY=$(echo $KEYS | node -e "const d=require('fs').readFileSync('/dev/stdin','utf8');console.log(JSON.parse(d).publicKey)")
PRIVATE_KEY=$(echo $KEYS | node -e "const d=require('fs').readFileSync('/dev/stdin','utf8');console.log(JSON.parse(d).privateKey)")

echo "✅ VAPID keys generated!"
echo ""
echo "Add these to your .env file:"
echo ""
echo "VAPID_PUBLIC_KEY=$PUBLIC_KEY"
echo "VAPID_PRIVATE_KEY=$PRIVATE_KEY"
echo "VAPID_EMAIL=mailto:your-email@example.com"
echo ""
echo "📋 Public key (for frontend):"
echo "$PUBLIC_KEY"
