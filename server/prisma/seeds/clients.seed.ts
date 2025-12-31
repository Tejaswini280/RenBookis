import { Client, PrismaClient } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';

export async function seedClients(prisma: PrismaClient, companyId: string) {
  console.log('🏢 Seeding clients...');

  const existingClients = await prisma.client.findMany({ where: { companyId } });
  if (existingClients.length === 0) {
    const company = await prisma.company.findUnique({ where: { id: companyId } });

    if (!company) {
      throw new Error(`Company ${companyId} not found`);
    }

    // Create company-specific clients
    const clientsData: Array<{
      name: string;
      email: string;
      phone: string;
      address: string;
      taxId?: string;
      paymentTerms: number;
      status: string;
      totalBilled: Decimal;
      totalPaid: Decimal;
      companyId: string;
    }> = [];

    if (company.name === 'RenBooks') {
      
      clientsData.push(
        { name: 'TechCorp Inc.', email: 'billing@techcorp.com', phone: '+1-555-0101', address: '456 Tech Ave, San Francisco, CA 94105', taxId: '12-3456789', paymentTerms: 30, status: 'Active', totalBilled: new Decimal(25000), totalPaid: new Decimal(20000), companyId },
        { name: 'StartupXYZ', email: 'accounts@startupxyz.com', phone: '+1-555-0102', address: '789 Innovation St, Palo Alto, CA 94102', taxId: '98-7654321', paymentTerms: 15, status: 'Active', totalBilled: new Decimal(15000), totalPaid: new Decimal(12000), companyId },
        { name: 'Enterprise Solutions', email: 'finance@enterprise.com', phone: '+1-555-0103', address: '321 Business Blvd, New York, NY 10001', taxId: '87-6543210', paymentTerms: 45, status: 'Active', totalBilled: new Decimal(35000), totalPaid: new Decimal(30000), companyId }
      );
    } else if (company.name === 'Renaissa AI Labs Pvt LTD.') {
      clientsData.push(
        { name: 'AI Solutions India', email: 'billing@aisolutions.in', phone: '+91-80-1234567', address: '123 MG Road, Bangalore, Karnataka 560001', taxId: '22AAAAA0000A1Z5', paymentTerms: 30, status: 'Active', totalBilled: new Decimal(500000), totalPaid: new Decimal(450000), companyId },
        { name: 'TechMahindra', email: 'accounts@techm.com', phone: '+91-80-7654321', address: '456 Electronic City, Bangalore, Karnataka 560100', taxId: '27AAACT1234F1Z8', paymentTerms: 45, status: 'Active', totalBilled: new Decimal(750000), totalPaid: new Decimal(700000), companyId },
        { name: 'Infosys Ltd', email: 'finance@infosys.com', phone: '+91-80-9876543', address: '789 Rajajinagar, Bangalore, Karnataka 560010', taxId: '29AAACI1234F1Z6', paymentTerms: 60, status: 'Active', totalBilled: new Decimal(1000000), totalPaid: new Decimal(950000), companyId }
      );
    } else if (company.name === 'Tesseract AI') {
      // Create 25 clients for Tesseract AI test data
      const clientTemplates = [
        { name: 'UK Tech Ventures', email: 'billing@uktech.co.uk', phone: '+44-20-7123456', address: '123 Oxford Street, London, UK EC1A 1BB', taxId: 'GB123456789', paymentTerms: 30 },
        { name: 'AI Research Group', email: 'accounts@airesearch.uk', phone: '+44-20-7987654', address: '456 Kings Road, London, UK SW3 5UH', taxId: 'GB987654321', paymentTerms: 45 },
        { name: 'Cambridge Analytics', email: 'finance@cambanalytics.co.uk', phone: '+44-1223-456789', address: '789 Mill Lane, Cambridge, UK CB2 1RX', taxId: 'GB456789123', paymentTerms: 60 },
        { name: 'London FinTech Hub', email: 'billing@londonfintech.uk', phone: '+44-20-3456789', address: '321 Canary Wharf, London, UK E14 5AB', taxId: 'GB789123456', paymentTerms: 30 },
        { name: 'Oxford AI Labs', email: 'accounts@oxfordai.uk', phone: '+44-1865-123456', address: '654 Science Park, Oxford, UK OX4 4GA', taxId: 'GB321654987', paymentTerms: 45 },
        { name: 'Manchester Data Corp', email: 'finance@manchesterdata.uk', phone: '+44-161-9876543', address: '987 Deansgate, Manchester, UK M3 4LQ', taxId: 'GB654987321', paymentTerms: 60 },
        { name: 'Birmingham Tech Solutions', email: 'billing@birminghamtech.uk', phone: '+44-121-4567890', address: '147 Bullring, Birmingham, UK B5 4BU', taxId: 'GB147258369', paymentTerms: 30 },
        { name: 'Leeds Innovation Centre', email: 'accounts@leedsinnovation.uk', phone: '+44-113-5678901', address: '258 Innovation Way, Leeds, UK LS2 9JT', taxId: 'GB258369147', paymentTerms: 45 },
        { name: 'Newcastle Digital Agency', email: 'finance@newcastledigital.uk', phone: '+44-191-6789012', address: '369 Quayside, Newcastle, UK NE1 3AF', taxId: 'GB369147258', paymentTerms: 60 },
        { name: 'Brighton Web Services', email: 'billing@brightonweb.uk', phone: '+44-1273-7890123', address: '741 Beach Road, Brighton, UK BN2 1TR', taxId: 'GB741852963', paymentTerms: 30 },
        { name: 'Edinburgh AI Partners', email: 'accounts@edinburghai.uk', phone: '+44-131-8901234', address: '852 Royal Mile, Edinburgh, UK EH1 2NG', taxId: 'GB852963741', paymentTerms: 45 },
        { name: 'Cardiff Tech Ventures', email: 'finance@cardifftech.uk', phone: '+44-29-9012345', address: '963 Bay Street, Cardiff, UK CF10 1BR', taxId: 'GB963741852', paymentTerms: 60 },
        { name: 'Bristol Data Analytics', email: 'billing@bristolanalytics.uk', phone: '+44-117-0123456', address: '159 Harbour Road, Bristol, UK BS1 5UH', taxId: 'GB159357486', paymentTerms: 30 },
        { name: 'Sheffield AI Research', email: 'accounts@sheffieldai.uk', phone: '+44-114-1234567', address: '357 Meadowhall, Sheffield, UK S9 1EP', taxId: 'GB357486159', paymentTerms: 45 },
        { name: 'Liverpool Tech Hub', email: 'finance@liverpooltech.uk', phone: '+44-151-2345678', address: '486 Albert Dock, Liverpool, UK L3 4AF', taxId: 'GB486159357', paymentTerms: 60 },
        { name: 'Glasgow Innovation Labs', email: 'billing@glasgowinnovation.uk', phone: '+44-141-3456789', address: '951 Buchanan Street, Glasgow, UK G1 3HL', taxId: 'GB951753864', paymentTerms: 30 },
        { name: 'Southampton Data Corp', email: 'accounts@southamptondata.uk', phone: '+44-23-4567890', address: '864 Ocean Village, Southampton, UK SO14 3TL', taxId: 'GB864951753', paymentTerms: 45 },
        { name: 'Norwich Tech Solutions', email: 'finance@norwichtech.uk', phone: '+44-1603-5678901', address: '753 Mousehold Lane, Norwich, UK NR1 4HW', taxId: 'GB753864951', paymentTerms: 60 },
        { name: 'Plymouth AI Centre', email: 'billing@plymouthai.uk', phone: '+44-1752-6789012', address: '642 Drake Circus, Plymouth, UK PL4 8AA', taxId: 'GB642975318', paymentTerms: 30 },
        { name: 'Exeter Digital Agency', email: 'accounts@exeterdigital.uk', phone: '+44-1392-7890123', address: '531 High Street, Exeter, UK EX4 3QR', taxId: 'GB531864297', paymentTerms: 45 },
        { name: 'Aberdeen Tech Hub', email: 'finance@aberdeentech.uk', phone: '+44-1224-8901234', address: '420 Union Street, Aberdeen, UK AB11 5PN', taxId: 'GB420753186', paymentTerms: 60 },
        { name: 'Swansea Innovation Labs', email: 'billing@swanseainnovation.uk', phone: '+44-1792-9012345', address: '319 Wind Street, Swansea, UK SA1 1EF', taxId: 'GB319642875', paymentTerms: 30 },
        { name: 'York Data Analytics', email: 'accounts@yorkdata.uk', phone: '+44-1904-0123456', address: '208 Micklegate, York, UK YO1 6JZ', taxId: 'GB208531764', paymentTerms: 45 },
        { name: 'Hull Tech Ventures', email: 'finance@hulltech.uk', phone: '+44-1482-1234567', address: '097 Marina, Hull, UK HU1 2BN', taxId: 'GB097420653', paymentTerms: 60 },
        { name: 'Derby AI Partners', email: 'billing@derbyai.uk', phone: '+44-1332-2345678', address: '786 Derby Road, Derby, UK DE1 3BA', taxId: 'GB786309542', paymentTerms: 30 }
      ];

      for (const client of clientTemplates) {
        const totalBilled = Math.floor(Math.random() * 200000) + 25000;
        const paidPercentage = 0.8 + Math.random() * 0.15; // 80-95% paid
        const totalPaid = Math.floor(totalBilled * paidPercentage);

        clientsData.push({
          name: client.name,
          email: client.email,
          phone: client.phone,
          address: client.address,
          taxId: client.taxId,
          paymentTerms: client.paymentTerms,
          status: 'Active',
          totalBilled: new Decimal(totalBilled),
          totalPaid: new Decimal(totalPaid),
          companyId
        });
      }
    } else if (company.name === 'Bridgepoint') {
      clientsData.push(
        { name: 'Aussie Mining Corp', email: 'billing@mining.com.au', phone: '+61-2-8765432', address: '123 Pitt Street, Sydney, NSW 2000', taxId: 'AU12345678901', paymentTerms: 30, status: 'Active', totalBilled: new Decimal(150000), totalPaid: new Decimal(140000), companyId },
        { name: 'Sydney Tech Hub', email: 'accounts@sydneytech.au', phone: '+61-2-3456789', address: '456 George Street, Sydney, NSW 2000', taxId: 'AU98765432109', paymentTerms: 45, status: 'Active', totalBilled: new Decimal(80000), totalPaid: new Decimal(75000), companyId },
        { name: 'Pacific Consulting', email: 'finance@pacific.au', phone: '+61-2-5678901', address: '789 Bond Street, Sydney, NSW 2000', taxId: 'AU45678912345', paymentTerms: 60, status: 'Active', totalBilled: new Decimal(200000), totalPaid: new Decimal(190000), companyId }
      );
    } else {
      // Default clients for any other companies
      clientsData.push(
        { name: `${company.name} Client 1`, email: `client1@${company.domain}`, phone: '+1-555-0101', address: '123 Client Street, Business City', taxId: '12-3456789', paymentTerms: 30, status: 'Active', totalBilled: new Decimal(25000), totalPaid: new Decimal(20000), companyId },
        { name: `${company.name} Client 2`, email: `client2@${company.domain}`, phone: '+1-555-0102', address: '456 Client Avenue, Business City', taxId: '98-7654321', paymentTerms: 15, status: 'Active', totalBilled: new Decimal(15000), totalPaid: new Decimal(12000), companyId },
        { name: `${company.name} Client 3`, email: `client3@${company.domain}`, phone: '+1-555-0103', address: '789 Client Blvd, Business City', taxId: '87-6543210', paymentTerms: 45, status: 'Active', totalBilled: new Decimal(35000), totalPaid: new Decimal(30000), companyId }
      );
    }

    await prisma.client.createMany({ data: clientsData });
  }

  console.log(`✅ Clients: ${existingClients.length} existing, created ${3 - existingClients.length} new`);
}
