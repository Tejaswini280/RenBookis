import fetch from 'node-fetch';
import { config } from '../config/environment.js';

interface GeoLocationData {
  country?: string;
  city?: string;
  region?: string;
  timezone?: string;
  latitude?: number;
  longitude?: number;
  isp?: string;
  org?: string;
}

class GeoLocationService {
  private cache = new Map<string, { data: GeoLocationData; timestamp: number }>();
  private readonly CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours

  /**
   * Get geolocation data for an IP address
   * Uses ipapi.co as the primary service (free tier)
   * Falls back to ip-api.com if needed
   */
  async getLocation(ipAddress: string): Promise<GeoLocationData | null> {
    // Skip localhost/private IPs
    if (this.isPrivateIP(ipAddress) || ipAddress === 'unknown') {
      return null;
    }

    // Check cache first
    const cached = this.cache.get(ipAddress);
    if (cached && (Date.now() - cached.timestamp) < this.CACHE_TTL) {
      return cached.data;
    }

    try {
      // Try ipapi.co first (free, no API key needed)
      const data = await this.lookupWithIpApi(ipAddress);

      if (data) {
        this.cache.set(ipAddress, { data, timestamp: Date.now() });
        return data;
      }

      // Fallback to ip-api.com
      const fallbackData = await this.lookupWithIpApiCom(ipAddress);
      if (fallbackData) {
        this.cache.set(ipAddress, { data: fallbackData, timestamp: Date.now() });
        return fallbackData;
      }

      return null;
    } catch (error) {
      console.error('GeoLocation lookup failed:', error);
      return null;
    }
  }

  private async lookupWithIpApi(ipAddress: string): Promise<GeoLocationData | null> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

      const response = await fetch(`https://ipapi.co/${ipAddress}/json/`, {
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        return null;
      }

      const data: any = await response.json();

      // Check if the response indicates an error
      if (data.error || data.reserved) {
        return null;
      }

      return {
        country: data.country_name,
        city: data.city,
        region: data.region,
        timezone: data.timezone,
        latitude: data.latitude,
        longitude: data.longitude,
        isp: data.org,
        org: data.org,
      };
    } catch (error) {
      console.warn('ipapi.co lookup failed:', error);
      return null;
    }
  }

  private async lookupWithIpApiCom(ipAddress: string): Promise<GeoLocationData | null> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

      const response = await fetch(`http://ip-api.com/json/${ipAddress}`, {
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        return null;
      }

      const data: any = await response.json();

      if (data.status !== 'success') {
        return null;
      }

      return {
        country: data.country,
        city: data.city,
        region: data.regionName,
        timezone: data.timezone,
        latitude: data.lat,
        longitude: data.lon,
        isp: data.isp,
        org: data.org,
      };
    } catch (error) {
      console.warn('ip-api.com lookup failed:', error);
      return null;
    }
  }

  private isPrivateIP(ipAddress: string): boolean {
    // Check for localhost and private IP ranges
    const privateRanges = [
      /^127\./,      // localhost
      /^10\./,       // private class A
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./, // private class B
      /^192\.168\./, // private class C
      /^169\.254\./, // link-local
      /^::1$/,       // IPv6 localhost
      /^fc00:/,      // IPv6 private
      /^fe80:/,      // IPv6 link-local
    ];

    return privateRanges.some(range => range.test(ipAddress));
  }

  /**
   * Batch lookup multiple IPs (useful for bulk operations)
   */
  async getLocationsBatch(ipAddresses: string[]): Promise<Map<string, GeoLocationData | null>> {
    const results = new Map<string, GeoLocationData | null>();

    // Process in batches to avoid overwhelming the API
    const batchSize = 10;
    for (let i = 0; i < ipAddresses.length; i += batchSize) {
      const batch = ipAddresses.slice(i, i + batchSize);
      const promises = batch.map(ip => this.getLocation(ip));

      try {
        const batchResults = await Promise.all(promises);
        batch.forEach((ip, index) => {
          results.set(ip, batchResults[index]);
        });
      } catch (error) {
        console.error('Batch geolocation lookup failed:', error);
        // Set null for failed batch
        batch.forEach(ip => results.set(ip, null));
      }

      // Small delay between batches to be respectful to free APIs
      if (i + batchSize < ipAddresses.length) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }

    return results;
  }

  /**
   * Clear cache (useful for testing or memory management)
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; hitRate: number } {
    return {
      size: this.cache.size,
      hitRate: 0, // Would need to track hits/misses to calculate this
    };
  }
}

// Export singleton instance
export const geoLocationService = new GeoLocationService();
export default geoLocationService;
