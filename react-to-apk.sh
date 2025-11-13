#!/bin/bash

# Universal React to APK Builder for Linux
# Place this script in your React project root and run it
# Usage: ./react-to-apk.sh [app-name] [package-id]

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

# Functions
print_header() {
    echo -e "${CYAN}"
    echo "╔══════════════════════════════════════════════════════════════╗"
    echo "║              Universal React to APK Creator                  ║"
    echo "║              Place in React project root & run              ║"
    echo "╚══════════════════════════════════════════════════════════════╝"
    echo -e "${NC}"
}

print_step() {
    echo -e "${BLUE}[STEP]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[✓]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[⚠]${NC} $1"
}

print_error() {
    echo -e "${RED}[✗]${NC} $1"
}

# Get project details
get_project_details() {
    print_step "Getting project details..."

    # Get project name from package.json or use provided argument
    if [ -n "$1" ]; then
        APP_NAME="$1"
    else
        APP_NAME=$(node -p "require('./package.json').name" 2>/dev/null || echo "react-app")
    fi

    # Generate package ID or use provided argument
    if [ -n "$2" ]; then
        PACKAGE_ID="$2"
    else
        # Convert app name to package ID format
        CLEAN_NAME=$(echo "$APP_NAME" | tr '[:upper:]' '[:lower:]' | sed 's/[^a-z0-9]//g')
        PACKAGE_ID="com.${CLEAN_NAME}.app"
    fi

    echo -e "${CYAN}App Name:${NC} $APP_NAME"
    echo -e "${CYAN}Package ID:${NC} $PACKAGE_ID"
}

# Setup Android SDK if needed
setup_android_sdk() {
    if [ ! -d "$HOME/Android/Sdk" ]; then
        print_step "Setting up Android SDK..."

        cd ~
        wget -q https://dl.google.com/android/repository/commandlinetools-linux-9477386_latest.zip
        unzip -q commandlinetools-linux-9477386_latest.zip
        mkdir -p Android/Sdk/cmdline-tools
        mv cmdline-tools Android/Sdk/cmdline-tools/latest
        rm commandlinetools-linux-9477386_latest.zip

        # Set environment variables
        export ANDROID_HOME=$HOME/Android/Sdk
        export PATH=$PATH:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools

        # Install required SDK components
        yes | $ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager "platform-tools" "platforms;android-33" "build-tools;33.0.0" > /dev/null

        print_success "Android SDK setup completed"
        cd - > /dev/null
    else
        print_success "Android SDK already exists"
    fi
}

# Setup Java if needed
setup_java() {
    if ! command -v java &> /dev/null; then
        print_step "Installing Java 21..."
        sudo apt update
        sudo apt install -y openjdk-21-jdk
    fi

    # Set JAVA_HOME
    export JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64
    print_success "Java setup completed"
}

# Clean up existing Android platform
cleanup_android_platform() {
    if [ -d "android" ]; then
        print_warning "Existing Android platform detected"
        print_step "Removing existing Android platform..."
        rm -rf android
        print_success "Existing Android platform removed"
    fi
}

# Function to start HTTP server for APK download
start_http_server() {
    local apk_dir="$1"
    local apk_file="$2"

    echo ""
    print_step "Starting HTTP server for APK download..."

    # Get local IP address
    LOCAL_IP=$(hostname -I | awk '{print $1}')

    echo -e "${GREEN}╔══════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${GREEN}║                    APK Download Server                      ║${NC}"
    echo -e "${GREEN}╚══════════════════════════════════════════════════════════════╝${NC}"
    echo ""
    echo -e "${CYAN}Server started successfully!${NC}"
    echo -e "${CYAN}Download your APK from:${NC}"
    echo ""
    echo -e "${YELLOW}  Local:${NC}    http://localhost:8000/$(basename "$apk_file")"
    echo -e "${YELLOW}  Network:${NC}  http://${LOCAL_IP}:8000/$(basename "$apk_file")"
    echo ""
    echo -e "${GREEN}Instructions:${NC}"
    echo "  1. Open the URL in your browser or share it with others on the same network"
    echo "  2. Download the APK file to your Android device"
    echo "  3. Install the APK (you may need to enable 'Unknown sources' in Android settings)"
    echo ""
    echo -e "${RED}Press Ctrl+C to stop the server${NC}"
    echo ""

    # Start Python HTTP server in the APK directory
    cd "$apk_dir"
    python3 -m http.server 8000
}

# Function to ask user for HTTP server
ask_for_server() {
    local apk_path="$1"
    local apk_dir=$(dirname "$apk_path")
    local apk_file=$(basename "$apk_path")

    echo ""
    echo -e "${CYAN}═══════════════════════════════════════════════════════════════${NC}"
    echo -e "${GREEN}🎉 APK creation completed successfully!${NC}"
    echo -e "${CYAN}═══════════════════════════════════════════════════════════════${NC}"
    echo ""

    while true; do
        echo -e "${YELLOW}Would you like to start an HTTP server to download the APK?${NC}"
        echo -e "${CYAN}This will allow you to easily download the APK to your phone via browser.${NC}"
        echo ""
        read -p "Start HTTP server? (y/n): " yn
        case $yn in
            [Yy]* )
                start_http_server "$apk_dir" "$apk_file"
                break
                ;;
            [Nn]* )
                echo ""
                print_success "APK is ready for manual transfer!"
                echo -e "${CYAN}APK Location:${NC} $apk_path"
                echo -e "${CYAN}You can manually copy this file to your Android device.${NC}"
                break
                ;;
            * )
                echo -e "${RED}Please answer yes (y) or no (n).${NC}"
                ;;
        esac
    done
}

# Main execution
main() {
    print_header

    get_project_details "$1" "$2"
    setup_java
    setup_android_sdk

    print_step "Building React application..."
    npm run build
    print_success "React build completed"

    print_step "Installing Capacitor..."
    npm install @capacitor/core @capacitor/cli @capacitor/android --save

    print_step "Configuring Capacitor..."
    cat > capacitor.config.ts << EOF
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: '$PACKAGE_ID',
  appName: '$APP_NAME',
  webDir: 'dist'
};

export default config;
EOF

    # Clean up existing Android platform before adding new one
    cleanup_android_platform

    print_step "Adding Android platform..."
    npx cap add android
    print_success "Android platform added successfully"

    print_step "Syncing web assets..."
    npx cap sync

    print_step "Building APK..."
    cd android
    export ANDROID_HOME=$HOME/Android/Sdk
    export JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64
    ./gradlew assembleDebug
    cd ..

    # Find and display APK location
    APK_PATH="android/app/build/outputs/apk/debug/app-debug.apk"
    if [ -f "$APK_PATH" ]; then
        print_success "APK created successfully!"
        echo -e "${GREEN}APK Location:${NC} $(pwd)/$APK_PATH"
        echo -e "${GREEN}File Size:${NC} $(du -h $APK_PATH | cut -f1)"

        # Ask user if they want to start HTTP server
        ask_for_server "$(pwd)/$APK_PATH"
    else
        print_error "APK creation failed"
        exit 1
    fi
}

# Run main function with all arguments
main "$@"

