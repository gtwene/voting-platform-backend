const express = require('express');
const router = express.Router();
const axios = require('axios');
const { HttpsProxyAgent } = require('https-proxy-agent');

/**
 * Test endpoint to verify static IP configuration
 * GET /api/test/check-ip
 */
router.get('/check-ip', async (req, res) => {
  try {
    const proxyUrl = process.env.QUOTAGUARDSTATIC_URL;
    
    // Test 1: Without proxy (dynamic IP - will change)
    const response1 = await axios.get('https://api.ipify.org?format=json');
    
    // Test 2: With proxy (static IP - should always be 34.226.234.116)
    const axiosConfig = {};
    if (proxyUrl) {
      axiosConfig.httpsAgent = new HttpsProxyAgent(proxyUrl);
    }
    const response2 = await axios.get('https://api.ipify.org?format=json', axiosConfig);
    
    res.json({
      success: true,
      message: 'IP Check Results',
      results: {
        withoutProxy: {
          ip: response1.data.ip,
          note: 'Dynamic IP - changes with each dyno restart'
        },
        withProxy: {
          ip: response2.data.ip,
          note: 'Static IP - should always be 34.226.234.116'
        },
        proxyConfigured: !!proxyUrl,
        expectedStaticIP: '34.226.234.116',
        isStatic: response2.data.ip === '34.226.234.116',
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

/**
 * Test AppsNmobile connection with proxy
 * GET /api/test/appsnmobile-connection
 */
router.get('/appsnmobile-connection', async (req, res) => {
  try {
    const AppsNmobileService = require('../services/appsnmobile.service');
    
    // Get current IP through proxy
    const proxyUrl = process.env.QUOTAGUARDSTATIC_URL;
    const axiosConfig = {};
    if (proxyUrl) {
      axiosConfig.httpsAgent = new HttpsProxyAgent(proxyUrl);
    }
    const ipResponse = await axios.get('https://api.ipify.org?format=json', axiosConfig);
    
    res.json({
      success: true,
      message: 'AppsNmobile Service Configuration',
      config: {
        baseUrl: AppsNmobileService.baseUrl,
        callbackUrl: AppsNmobileService.callbackUrl,
        serviceId: AppsNmobileService.serviceId ? '***configured***' : 'not configured',
        clientKey: AppsNmobileService.clientKey ? '***configured***' : 'not configured',
        secretKey: AppsNmobileService.secretKey ? '***configured***' : 'not configured',
        proxyConfigured: !!AppsNmobileService.proxyUrl,
        currentStaticIP: ipResponse.data.ip,
        expectedIP: '34.226.234.116',
        ipMatches: ipResponse.data.ip === '34.226.234.116',
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

/**
 * Health check for proxy
 * GET /api/test/proxy-health
 */
router.get('/proxy-health', async (req, res) => {
  try {
    const proxyUrl = process.env.QUOTAGUARDSTATIC_URL;
    
    if (!proxyUrl) {
      return res.status(500).json({
        success: false,
        message: 'QuotaGuard Static proxy not configured',
        installed: false
      });
    }

    // Multiple IP checks to verify consistency
    const checks = [];
    const axiosConfig = {
      httpsAgent: new HttpsProxyAgent(proxyUrl)
    };

    for (let i = 0; i < 3; i++) {
      const response = await axios.get('https://api.ipify.org?format=json', axiosConfig);
      checks.push(response.data.ip);
      
      // Small delay between checks
      if (i < 2) {
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }

    const allSame = checks.every(ip => ip === checks[0]);
    const expectedIP = '34.226.234.116';
    const isCorrectIP = checks[0] === expectedIP;

    res.json({
      success: true,
      message: 'Proxy Health Check',
      results: {
        proxyInstalled: true,
        ipConsistent: allSame,
        allChecks: checks,
        staticIP: checks[0],
        expectedIP: expectedIP,
        isCorrectStaticIP: isCorrectIP,
        status: allSame && isCorrectIP ? '✅ Healthy' : '⚠️ Issue detected'
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

module.exports = router;