import { DateHelper } from '@bryntum/core-enterprise';

export const
    dayMs   = 24 * 60 * 60 * 1000,
    // Mon 18 Jan
    dayDate = date => DateHelper.format(new Date(date), 'ddd D MMM'),
    money   = amount => `€${Math.round(amount).toLocaleString('en-US')}`;
