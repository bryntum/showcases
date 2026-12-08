import { DateHelper } from '@bryntum/core-enterprise';

/**
 * How the showcase writes dates, days of slip and money
 */
export const
    monthYear = date => DateHelper.format(new Date(date), 'MMM YYYY'),
    dayDate   = date => DateHelper.format(new Date(date), 'D MMM YYYY'),
    dayMonth  = date => DateHelper.format(new Date(date), 'D MMM'),
    // "+182 d", "−3 d"
    slip      = days => `${days < 0 ? '−' : '+'}${Math.abs(days)} d`,
    count     = value => value.toLocaleString('en-GB'),
    // Million euro: "€42.1 M", whole from a hundred, "−€2.6 M"
    money     = value => `${value < 0 ? '−' : ''}€${Math.abs(value) >= 100 ? Math.round(Math.abs(value)) : Math.abs(value).toFixed(1)} M`,
    // What a scenario adds to a sum: "+€12.0 M", "−€7.6 M"
    moneyMore = value => `${value < 0 ? '' : '+'}${money(value)}`;
