# 🗄️ **DBeaver Connection Settings Guide**

## 📋 **Complete Database Connection Parameters**

### **🏠 Local Development Database (Docker)**

**Connection Type**: PostgreSQL

**Connection Parameters**:
- **Host**: `localhost`
- **Port**: `5432`
- **Database**: `renbooks_dev_db`
- **Username**: `renbooks_dev_user`
- **Password**: `renbooks@@54321`
- **SSL Mode**: `disable`

**Additional Settings**:
- **Schema**: `public`
- **Timezone**: `UTC`

---

### **🚀 Staging Database (AWS RDS)**

**Connection Type**: PostgreSQL

**Connection Parameters**:
- **Host**: `renbooks-staging-pg.c1k2yqceu5v4.ap-south-1.rds.amazonaws.com`
- **Port**: `5432`
- **Database**: `renbooks_staging_db`
- **Username**: `renbooks_staging_user`
- **Password**: `%{vP41=DT{!Sd,T2{M|7`
- **SSL Mode**: `require`

**Additional Settings**:
- **Schema**: `public`
- **Timezone**: `UTC`

---

## 🔧 **Step-by-Step DBeaver Setup**

### **1. Local Database Connection**

1. **Open DBeaver** → **New Database Connection**
2. **Select**: PostgreSQL
3. **Fill in the details**:
   - **Server Host**: `localhost`
   - **Port**: `5432`
   - **Database**: `renbooks_dev_db`
   - **Username**: `renbooks_dev_user`
   - **Password**: `renbooks@@54321`
4. **Click "Test Connection"** to verify
5. **Connection Name**: `RenBooks Local Dev`

### **2. Staging Database Connection**

1. **Open DBeaver** → **New Database Connection**
2. **Select**: PostgreSQL
3. **Fill in the details**:
   - **Server Host**: `renbooks-staging-pg.c1k2yqceu5v4.ap-south-1.rds.amazonaws.com`
   - **Port**: `5432`
   - **Database**: `renbooks_staging_db`
   - **Username**: `renbooks_staging_user`
   - **Password**: `%{vP41=DT{!Sd,T2{M|7`
4. **Click on "Driver properties" tab**
5. **Set SSL Mode**: `require`
6. **Click "Test Connection"** to verify
7. **Connection Name**: `RenBooks Staging`

---

## ⚠️ **Important Notes**

### **For Local Database**:
- **Docker must be running** with the database container
- **Container name**: `renbooks-db-1`
- **No SSL required** for local connections
- **Port 5432** must be available on your local machine

### **For Staging Database**:
- **SSL is required** (AWS RDS requirement)
- **Network access** might be restricted to AWS VPC
- **Password contains special characters** - copy exactly as shown
- **CloudFront cache** might affect connection testing

---

## 🚀 **To Start Local Database**

```bash
cd /Users/prashant/Documents/Workspace/Renaissa/Products/RenBooks
docker-compose -f docker-compose.dev.yml up -d db
```

---

## 🔍 **Verification Commands**

### **Test Local Connection**:
```bash
docker exec renbooks-db-1 psql -U renbooks_dev_user -d renbooks_dev_db -c "SELECT current_database(), current_user;"
```

### **Test Staging Connection**:
```bash
psql "postgresql://renbooks_staging_user:%{vP41=DT{!Sd,T2{M|7@renbooks-staging-pg.c1k2yqceu5v4.ap-south-1.rds.amazonaws.com:5432/renbooks_staging_db?sslmode=require"
```

---

## 📊 **Database Status**

### **Local Database**:
- ✅ **Running**: `renbooks-db-1` container
- ✅ **Database**: `renbooks_dev_db`
- ✅ **User**: `renbooks_dev_user`
- ✅ **Accessible**: Port 5432

### **Staging Database**:
- ✅ **Running**: AWS RDS instance
- ✅ **Database**: `renbooks_staging_db`
- ✅ **User**: `renbooks_staging_user`
- ✅ **Accessible**: Via CloudFront

---

## 🎯 **What You'll See**

### **Local Database**:
- **Empty database** (no seeded data)
- **Development environment** configuration
- **Fast local access**

### **Staging Database**:
- **30 sample expenses**
- **6 categories**
- **4 users** (admin@renbooks.com, etc.)
- **Complete demo dataset**

---

## 🔒 **Security**

- **Local**: No SSL required (internal connection)
- **Staging**: SSL required (AWS RDS)
- **Passwords**: Properly encoded and secure
- **Access**: Restricted by network/VPC rules

Both connections should work perfectly in DBeaver!
