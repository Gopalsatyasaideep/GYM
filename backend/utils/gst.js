/**
 * GST Calculation Utilities for Indian Market
 * HSN 999723 - Gym/Fitness memberships @ 18% GST
 * HSN 9506 - Sports equipment @ 18% GST
 */

const GST_RATE = parseFloat(process.env.GST_RATE) || 18;

/**
 * Calculate GST breakdown from a total amount (inclusive of GST)
 * @param {number} totalAmount - Total amount including GST
 * @param {number} rate - GST rate (default 18%)
 * @returns {Object} GST breakdown
 */
const calculateGSTFromTotal = (totalAmount, rate = GST_RATE) => {
  const baseAmount = Math.round((totalAmount / (1 + rate / 100)) * 100) / 100;
  const totalGst = Math.round((totalAmount - baseAmount) * 100) / 100;
  const cgst = Math.round((totalGst / 2) * 100) / 100;
  const sgst = Math.round((totalGst / 2) * 100) / 100;

  return {
    baseAmount,
    cgst,
    sgst,
    cgstRate: rate / 2,
    sgstRate: rate / 2,
    totalGst,
    totalAmount: Math.round(totalAmount * 100) / 100,
  };
};

/**
 * Calculate GST and total from base amount (exclusive of GST)
 * @param {number} baseAmount - Base amount before tax
 * @param {number} rate - GST rate (default 18%)
 * @returns {Object} GST breakdown with total
 */
const calculateGSTFromBase = (baseAmount, rate = GST_RATE) => {
  const totalGst = Math.round((baseAmount * rate / 100) * 100) / 100;
  const cgst = Math.round((totalGst / 2) * 100) / 100;
  const sgst = Math.round((totalGst / 2) * 100) / 100;
  const totalAmount = Math.round((baseAmount + totalGst) * 100) / 100;

  return {
    baseAmount: Math.round(baseAmount * 100) / 100,
    cgst,
    sgst,
    cgstRate: rate / 2,
    sgstRate: rate / 2,
    totalGst,
    totalAmount,
  };
};

/**
 * Generate GST invoice line items
 * @param {Object} payment - Payment document
 * @param {Object} plan - Plan document
 * @returns {Object} Formatted invoice data
 */
const generateInvoiceData = (payment, plan, member, user) => {
  const gst = calculateGSTFromTotal(payment.amount);
  
  return {
    invoiceNumber: payment.invoiceNumber,
    date: payment.createdAt,
    seller: {
      name: 'EQUINOXX',
      gstin: 'XXAAXXXXXXXXX', // Placeholder GSTIN
      address: 'Kakinada, Andhra Pradesh, India',
      state: 'Andhra Pradesh',
      stateCode: '37',
    },
    buyer: {
      name: `${user.firstName} ${user.lastName}`,
      phone: user.phone,
      email: user.email,
      memberId: member.memberId,
    },
    items: [{
      description: plan ? plan.name : payment.description,
      hsnCode: payment.hsnCode || '999723',
      quantity: 1,
      rate: gst.baseAmount,
      amount: gst.baseAmount,
    }],
    taxDetails: {
      cgst: { rate: gst.cgstRate, amount: gst.cgst },
      sgst: { rate: gst.sgstRate, amount: gst.sgst },
      totalTax: gst.totalGst,
    },
    total: gst.totalAmount,
    amountInWords: numberToWords(gst.totalAmount),
    currency: 'INR',
  };
};

/**
 * Convert number to words (Indian system)
 */
const numberToWords = (num) => {
  if (num === 0) return 'Zero Rupees';
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const convert = (n) => {
    if (n < 20) return ones[n];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '');
    if (n < 1000) return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' and ' + convert(n % 100) : '');
    if (n < 100000) return convert(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 ? ' ' + convert(n % 1000) : '');
    if (n < 10000000) return convert(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 ? ' ' + convert(n % 100000) : '');
    return convert(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 ? ' ' + convert(n % 10000000) : '');
  };

  const whole = Math.floor(num);
  const paise = Math.round((num - whole) * 100);
  let result = convert(whole) + ' Rupees';
  if (paise > 0) result += ' and ' + convert(paise) + ' Paise';
  return result + ' Only';
};

module.exports = { calculateGSTFromTotal, calculateGSTFromBase, generateInvoiceData, numberToWords };
