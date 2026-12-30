const CURRENCY_SYMBOLS = { GBP: '£', USD: '$', EUR: '€', BDT: '৳' };

export function formatMoney(minor, currency = 'GBP') {
    const sym = CURRENCY_SYMBOLS[currency] || `${currency} `;
    return `${sym}${(Number(minor || 0) / 100).toLocaleString('en-GB', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

export const LEAD_STATUS_BADGES = {
    new: 'bg-[#FFF5E6] text-[#8A5A10] border-[#F0D5A8]',
    contacted: 'bg-[#EEF3FB] text-[#1D4E89] border-[#C7D9F2]',
    qualified: 'bg-[#EDF5F1] text-[#12352C] border-[#B7D4C6]',
    proposal_sent: 'bg-[#F1F5F9] text-[#0E1116] border-[#CBD5E1]',
    won: 'bg-[#12352C] text-[#F7F8F6] border-[#12352C]',
    archived: 'bg-[#ECEEEB] text-[#47505B] border-[#D3D7D2]',
};
