# Deployment Guide for Mustang Fries & Burger Portal

This is a **full-stack application** with:
- React frontend (Vite)
- Express.js backend
- SQLite database
- File uploads

## ❌ Why Netlify Won't Work

Netlify is for **static sites only**. Your app needs:
- A running Node.js server
- Database persistence (SQLite)
- File storage for uploads
- Backend API endpoints

## ✅ Recommended Deployment Platforms

### Option 1: Render.com (EASIEST - RECOMMENDED)

**Steps:**
1. Push your code to GitHub
2. Go to https://render.com
3. Sign up and create a "New Web Service"
4. Connect your GitHub repository
5. Render will auto-detect the `render.yaml` file
6. Click "Create Web Service"
7. Wait for deployment (5-10 minutes)

**Features:**
- ✅ Free tier available
- ✅ Persistent disk storage (for SQLite & uploads)
- ✅ Auto-deploy from GitHub
- ✅ Free SSL certificate
- ✅ Custom domain support

**Environment Variables to Set:**
- `NODE_ENV`: production
- `SEED_ADMIN_EMAIL`: mustangfriesburger@gmail.com
- `SEED_ADMIN_PASSWORD`: Mustang@Fb62
- `GOOGLE_MAPS_PLATFORM_KEY`: (your Google Maps API key)

### Option 2: Railway.app

**Steps:**
1. Push code to GitHub
2. Go to https://railway.app
3. Create new project from GitHub repo
4. Railway auto-detects Node.js
5. Add environment variables
6. Deploy

**Features:**
- ✅ $5 free credit monthly
- ✅ Persistent volumes
- ✅ Easy setup
- ✅ Great performance

### Option 3: Fly.io

**Steps:**
1. Install Fly CLI: `npm install -g flyctl`
2. Login: `fly auth login`
3. Launch: `fly launch` (uses fly.toml)
4. Deploy: `fly deploy`

**Features:**
- ✅ Free tier: 3 shared VMs
- ✅ Global edge deployment
- ✅ Persistent volumes
- ✅ Best for scale

## 📦 What's Included in This Repo

- ✅ `render.yaml` - Render.com configuration
- ✅ `railway.json` - Railway.app configuration  
- ✅ `fly.toml` - Fly.io configuration
- ✅ Build scripts in `package.json`

## 🚀 Quick Start (Render.com)

```bash
# 1. Push to GitHub
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin YOUR_GITHUB_REPO_URL
git push -u origin main

# 2. Go to render.com
# 3. New Web Service → Connect GitHub repo
# 4. Deploy (auto-detects render.yaml)
```

## 🔧 Build Commands

```bash
# Development
npm run dev

# Production Build
npm run build

# Production Start
npm start
```

## 📝 Important Notes

1. **Database**: SQLite file (`db.sqlite`) needs persistent storage
2. **Uploads**: Files in `/uploads` need persistent storage
3. **Environment Variables**: Set in deployment platform dashboard
4. **Admin Credentials**: 
   - Email: mustangfriesburger@gmail.com
   - Password: Mustang@Fb62

## 🆘 Troubleshooting

### Build Fails
- Make sure `package.json` has all dependencies
- Check Node.js version (should be 18+)

### Database Not Persisting
- Ensure persistent disk/volume is mounted
- Check mount path matches database location

### Uploads Not Saving
- Verify `/uploads` directory is in persistent storage
- Check write permissions

## 🌐 After Deployment

1. Visit your deployed URL
2. Test the public site
3. Go to footer → Click "Staff Admin Login"
4. Login with admin credentials
5. Configure settings in admin panel

## 💡 Support

For deployment issues, check platform-specific docs:
- Render: https://render.com/docs
- Railway: https://docs.railway.app
- Fly: https://fly.io/docs
