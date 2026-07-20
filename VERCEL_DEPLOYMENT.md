# Vercel Deployment Guide - Dual Neon & Supabase

Complete guide to deploy your dual-provider chat app to Vercel with automatic migrations and environment switching.

## Prerequisites

- [ ] Vercel account (https://vercel.com)
- [ ] GitHub repository connected to Vercel
- [ ] Neon or Supabase database created
- [ ] Database connection strings obtained

## Step 1: Prepare Your Local Repository

```bash
# 1. Ensure all code is committed
git status
git add .
git commit -m "feat: dual Neon/Supabase setup"

# 2. Push to GitHub
git push origin main
```

## Step 2: Create Vercel Project

### Option A: Deploy from GitHub UI

1. Go to https://vercel.com
2. Click "Add New..." → "Project"
3. Import your GitHub repository
4. Project created with default settings

### Option B: Deploy from CLI

```bash
# Install Vercel CLI
npm i -g vercel

# Link project
vercel link

# Deploy
vercel --prod
```

## Step 3: Set Environment Variables

### In Vercel Dashboard

1. Go to your project settings
2. Navigate to **Settings** → **Environment Variables**
3. Add the following variables for **Production**:

| Variable | Value | Notes |
|----------|-------|-------|
| `DATABASE_PROVIDER` | `neon` or `supabase` | Choose your primary provider |
| `NEON_POSTGRES_URL` | Your Neon connection string | Get from Neon dashboard |
| `SUPABASE_POSTGRES_URL` | Your Supabase connection string | Get from Supabase dashboard |
| `AUTH_SECRET` | `openssl rand -base64 32` | (Optional for solo app) |

### Getting Connection Strings

**Neon:**
1. Go to https://console.neon.tech
2. Select your project
3. Click "Connection Details"
4. Copy the **Connection string**
5. Format: `postgresql://user:password@host/database`

**Supabase:**
1. Go to https://supabase.com/dashboard
2. Select your project
3. Click "Settings" → "Database"
4. Copy the **Connection string**
5. Format: `postgresql://postgres:[password]@db.[project-id].supabase.co:5432/postgres`

### Using Vercel CLI

```bash
# Set production variables
vercel env add DATABASE_PROVIDER
# When prompted, enter: neon

vercel env add NEON_POSTGRES_URL
# Paste your Neon connection string

vercel env add SUPABASE_POSTGRES_URL
# Paste your Supabase connection string

vercel env add AUTH_SECRET
# Generate: openssl rand -base64 32
```

## Step 4: Configure Automatic Migrations

The build process automatically runs migrations:

```json
// package.json (already configured)
{
  "scripts": {
    "build": "tsx lib/db/migrate && next build --turbopack"
  }
}
```

**What happens:**
1. Build starts
2. `npm run db:migrate` executes
3. All pending migrations run
4. Next.js builds application
5. Deployment completes

## Step 5: Deploy

### From GitHub

Push to your repository - Vercel automatically deploys:
```bash
git push origin main
```

### From CLI

```bash
vercel --prod
```

### From Vercel UI

1. Dashboard → Select Project
2. Click "Deployments"
3. Manual trigger if needed

## Step 6: Verify Deployment

### Check Logs

```bash
vercel logs --prod
```

Look for:
```
🗄️  Connecting to Neon database
📍 Provider: neon
✅ Database connection initialized
⏳ Running migrations on neon...
✅ Migrations completed
```

### Test Application

1. Visit your deployed URL: `https://your-app.vercel.app`
2. Test chat functionality
3. Check console for errors

### Test Database Connection

```bash
# View deployment logs
vercel logs --prod --follow
```

## Step 7: Monitor & Maintain

### Enable Analytics

In Vercel Dashboard:
1. **Settings** → **Analytics**
2. Enable Web Analytics
3. Monitor performance metrics

### Database Monitoring

**Neon Dashboard:**
- Monitor query performance
- Check connection pool usage
- Review backup status

**Supabase Dashboard:**
- Monitor database size
- Check connection usage
- Review query performance

### Logs & Errors

```bash
# View live logs
vercel logs --prod --follow

# View past deployments
vercel deployments --prod
```

## Switching Between Providers

To switch from Neon to Supabase (or vice versa):

### 1. Update Environment Variable

```bash
vercel env rm DATABASE_PROVIDER --prod
vercel env add DATABASE_PROVIDER
# Enter: supabase (or neon)
```

### 2. Trigger Redeploy

```bash
vercel --prod
```

The app will automatically:
- Connect to the new provider
- Run any pending migrations
- Start using the new database

## Troubleshooting

### "Database connection failed" Error

**Cause:** Connection string invalid or network blocked

**Fix:**
1. Verify connection string is correct
2. Check database is online
3. Ensure Vercel IP whitelist (if applicable)
4. Test locally with same connection string

### Migration Failures

**Cause:** Schema mismatch or migration error

**Fix:**
1. Check migration logs: `vercel logs --prod`
2. Verify local migrations run successfully
3. Check database isn't locked
4. Manual migration fix if needed

### Build Timeouts

**Cause:** Migrations taking too long

**Fix:**
1. Check for large data migrations
2. Increase Vercel timeout limits
3. Consider running migrations separately

### Provider Switching Not Working

**Cause:** Wrong environment variable or stale cache

**Fix:**
1. Clear Vercel cache: Dashboard → Settings → Git → Redeploy
2. Verify DATABASE_PROVIDER is set correctly
3. Check both connection strings are valid
4. Redeploy with `vercel --prod`

## Production Best Practices

### Security

- [ ] Never commit database URLs to Git
- [ ] Use Vercel's environment variable encryption
- [ ] Rotate credentials regularly
- [ ] Enable database authentication only from Vercel IPs
- [ ] Use separate databases for different environments

### Performance

- [ ] Monitor database connection usage
- [ ] Keep query count under control
- [ ] Enable caching where possible
- [ ] Use connection pooling (both providers support)

### Reliability

- [ ] Enable automated backups (both providers)
- [ ] Test disaster recovery procedures
- [ ] Monitor error rates
- [ ] Keep logs for debugging
- [ ] Plan for scaling needs

### Data Management

- [ ] Regular backups enabled
- [ ] Point-in-time recovery available
- [ ] Data retention policies set
- [ ] Compliance requirements met

## Environment Strategy

### Development (.env.local)

```bash
DATABASE_PROVIDER=neon
NEON_POSTGRES_URL=postgresql://...
```

### Staging (Optional separate Vercel project)

```bash
DATABASE_PROVIDER=neon
NEON_POSTGRES_URL=postgresql://... (staging db)
```

### Production (Vercel project)

```bash
DATABASE_PROVIDER=neon
NEON_POSTGRES_URL=postgresql://... (prod db)
SUPABASE_POSTGRES_URL=postgresql://... (backup)
```

## Disaster Recovery

### Backup Restoration

**Neon:**
1. Dashboard → Databases
2. Select database
3. Click "Backups"
4. Restore from backup

**Supabase:**
1. Dashboard → Database
2. Click "Backups"
3. Select restore point
4. Confirm restoration

### Provider Failover

If one provider fails:

1. Ensure you have connection strings for both
2. Change `DATABASE_PROVIDER` to backup
3. Redeploy: `vercel --prod`
4. Application uses backup provider

## Support Resources

- **Vercel Docs:** https://vercel.com/docs
- **Neon Docs:** https://neon.tech/docs
- **Supabase Docs:** https://supabase.com/docs
- **Next.js Docs:** https://nextjs.org/docs

## Deployment Checklist

Before going live:

- [ ] All env vars set in Vercel
- [ ] Test deployment in staging/preview
- [ ] Verify database connectivity
- [ ] Run migrations successfully
- [ ] Test application functionality
- [ ] Check error logs for issues
- [ ] Monitor initial traffic
- [ ] Enable database backups
- [ ] Set up alerting/monitoring
- [ ] Document your setup

## Post-Deployment

After 1 week:
- [ ] Monitor database performance
- [ ] Check error rates
- [ ] Review logs for issues
- [ ] Verify backups working
- [ ] Test provider switching (optional)

After 1 month:
- [ ] Analyze usage patterns
- [ ] Optimize queries if needed
- [ ] Plan for scaling
- [ ] Review and rotate secrets

## Quick Commands Reference

```bash
# View logs
vercel logs --prod --follow

# Add environment variable
vercel env add DATABASE_PROVIDER

# Remove environment variable
vercel env rm DATABASE_PROVIDER --prod

# List deployments
vercel deployments --prod

# View project settings
vercel env list

# Force redeploy
vercel --prod --force

# Clear cache and redeploy
# (Use Vercel UI: Settings → Git → Redeploy)
```

## Contact & Support

- **Issues:** Check application logs in Vercel dashboard
- **Database Issues:** Contact Neon or Supabase support
- **Deployment Issues:** Check Vercel status page or contact support

---

For more details, see `SETUP_DUAL_DATABASE.md`
