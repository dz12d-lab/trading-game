import { formatPrice, getPairBySymbol } from '../data/markets';
import type {
  AssetCategory,
  CandlePoint,
  EducationalSignal,
  SignalEngineOutput,
  SignalSchool,
  SignalZoneLine,
} from '../types/trading';

function roundPrice(val: number, precision: number): number {
  const f = 10 ** precision;
  return Math.round(val * f) / f;
}

function getFundamentalNote(category: AssetCategory, side: 'long' | 'short'): string {
  if (category === 'gold') {
    return side === 'long'
      ? 'الذهب يستفيد عادةً من تراجع الدولار الأمريكي أو هبوط عوائد السندات، أو ارتفاع التوقعات بخفض الفائدة واللجوء للملاذات الآمنة.'
      : 'يتعرض الذهب للضغط الهبوطي عندما يقوى الدولار الأمريكي وترتفع عوائد سندات الخزانة أو تأتي بيانات التضخم والوظائف الأمريكية أقوى من المتوقع.';
  }
  if (category === 'forex') {
    return side === 'long'
      ? 'تحقق قبل التنفيذ من المفكرة الاقتصادية: أخبار الفائدة، التضخم (CPI)، والوظائف (NFP) قد تبطل النماذج الفنية لحظياً في أزواج العملات.'
      : 'احذر من تقلبات السيولة وقت صدور أخبار البنوك المركزية؛ قوة العملة المقابلة أو مفاجآت التضخم تعزز عادةً الاتجاه الهابط.';
  }
  return side === 'long'
    ? 'في سوق الكريبتو، تدفقات السيولة إلى الصناديق المؤسسية وتراجع مؤشر الدولار (DXY) يعززان نجاح إشارات الصعود الفنية.'
    : 'تشديد السيولة العالمية أو هبوط البيتكوين القيادي غالباً ما يرفع احتمال استمرار التصحيح في العملات البديلة.';
}

/** Calculates Wilder RSI series matching candle indices */
export function computeRsiSeries(candles: readonly CandlePoint[], period = 14): Array<number | null> {
  const out: Array<number | null> = new Array(candles.length).fill(null);
  if (candles.length <= period) return out;

  let gainSum = 0;
  let lossSum = 0;
  for (let i = 1; i <= period; i++) {
    const prev = candles[i - 1]!.close;
    const curr = candles[i]!.close;
    const diff = curr - prev;
    if (diff >= 0) gainSum += diff;
    else lossSum += Math.abs(diff);
  }

  let avgGain = gainSum / period;
  let avgLoss = lossSum / period;
  out[period] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);

  for (let i = period + 1; i < candles.length; i++) {
    const diff = candles[i]!.close - candles[i - 1]!.close;
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? Math.abs(diff) : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    out[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }

  return out;
}

function computeEmaValues(values: readonly number[], period: number): number[] {
  if (values.length === 0) return [];
  const k = 2 / (period + 1);
  const res: number[] = [values[0]!];
  for (let i = 1; i < values.length; i++) {
    res.push(values[i]! * k + res[i - 1]! * (1 - k));
  }
  return res;
}

/** Calculates MACD (12, 26, 9) arrays */
export function computeMacdSeries(
  candles: readonly CandlePoint[]
): Array<{ macd: number; signal: number; histogram: number }> {
  if (candles.length < 30) return [];
  const closes = candles.map((c) => c.close);
  const ema12 = computeEmaValues(closes, 12);
  const ema26 = computeEmaValues(closes, 26);
  const macdLine = ema12.map((v, i) => v - (ema26[i] ?? v));
  const signalLine = computeEmaValues(macdLine, 9);

  return macdLine.map((macd, i) => {
    const signal = signalLine[i] ?? macd;
    return {
      macd,
      signal,
      histogram: macd - signal,
    };
  });
}

function findPivotIndices(
  candles: readonly CandlePoint[],
  lookback = 3
): { highs: number[]; lows: number[] } {
  const highs: number[] = [];
  const lows: number[] = [];

  for (let i = lookback; i < candles.length - lookback; i++) {
    const current = candles[i]!;
    let isHigh = true;
    let isLow = true;

    for (let j = i - lookback; j <= i + lookback; j++) {
      if (j === i) continue;
      const other = candles[j]!;
      if (other.high >= current.high) isHigh = false;
      if (other.low <= current.low) isLow = false;
    }

    if (isHigh) highs.push(i);
    if (isLow) lows.push(i);
  }
  return { highs, lows };
}

function emptyOutput(): SignalEngineOutput {
  return {
    signals: [],
    zoneLines: [],
    activeRsi: null,
    activeMacd: null,
    fibLevels: null,
  };
}

function runClassicSchool(candles: readonly CandlePoint[], symbol: string): SignalEngineOutput {
  const pair = getPairBySymbol(symbol);
  const rsiSeries = computeRsiSeries(candles, 14);
  const macdSeries = computeMacdSeries(candles);
  const pivots = findPivotIndices(candles, 3);

  const recentSupportIdx = pivots.lows.length > 0 ? pivots.lows[pivots.lows.length - 1]! : null;
  const recentResistanceIdx = pivots.highs.length > 0 ? pivots.highs[pivots.highs.length - 1]! : null;
  const supportPrice = recentSupportIdx !== null ? candles[recentSupportIdx]!.low : null;
  const resistancePrice = recentResistanceIdx !== null ? candles[recentResistanceIdx]!.high : null;

  const zoneLines: SignalZoneLine[] = [];
  if (supportPrice !== null) {
    zoneLines.push({
      id: 'classic-support',
      price: supportPrice,
      color: '#10B981',
      title: 'دعم كلاسيكي',
      dashed: true,
    });
  }
  if (resistancePrice !== null) {
    zoneLines.push({
      id: 'classic-resistance',
      price: resistancePrice,
      color: '#F43F5E',
      title: 'مقاومة كلاسيكية',
      dashed: true,
    });
  }

  const signals: EducationalSignal[] = [];
  const minCooldown = 7;
  let lastSignalIdx = -99;

  for (let i = 28; i < candles.length - 1; i++) {
    if (i - lastSignalIdx < minCooldown) continue;
    const c = candles[i]!;
    const rsi = rsiSeries[i];
    const macd = macdSeries[i];
    const prevMacd = macdSeries[i - 1];
    if (rsi === null || !macd || !prevMacd) continue;

    const bullCross = prevMacd.macd <= prevMacd.signal && macd.macd > macd.signal;
    const bearCross = prevMacd.macd >= prevMacd.signal && macd.macd < macd.signal;
    const nearSupport = supportPrice !== null && Math.abs(c.low - supportPrice) / c.close < 0.008;
    const nearResistance = resistancePrice !== null && Math.abs(c.high - resistancePrice) / c.close < 0.008;

    const bullTrigger = (bullCross && rsi < 62) || (rsi < 34 && c.close > c.open);
    const bearTrigger = (bearCross && rsi > 38) || (rsi > 66 && c.close < c.open);

    if (bullTrigger) {
      const conditions: string[] = [`مؤشر RSI(14) عند ${rsi.toFixed(1)}`];
      if (bullCross) conditions.push('تقاطع صاعد لخط MACD فوق خط الإشارة (Signal).');
      if (rsi < 34) conditions.push('ارتداد من منطقة تشبع بيعي مع شمعة إيجابية.');
      if (nearSupport && supportPrice !== null) {
        conditions.push(`تفاعل السعر قرب مستوى دعم محوري (${formatPrice(supportPrice, symbol)}).`);
      }

      signals.push({
        id: `classic-long-${c.time}`,
        time: c.time,
        price: c.close,
        side: 'long',
        school: 'classic',
        titleAr: bullCross ? 'تقاطع MACD صاعد' : 'ارتداد RSI من تشبع بيعي',
        summaryAr:
          'ظهرت إشارة شراء كلاسيكية نتيجة توافق زخم مؤشري RSI وMACD مع سلوك السعر قرب مستوى دعم، ما يشير إلى احتمالية بدء موجة ارتداد صاعدة.',
        technicalConditionsAr: conditions,
        fundamentalContextAr: getFundamentalNote(pair.category, 'long'),
        confidence: bullCross && (nearSupport || rsi < 42) ? 'high' : 'medium',
        suggestedInvalidation: roundPrice(Math.min(c.low, candles[i - 1]!.low) * 0.996, pair.precision),
        suggestedTarget: roundPrice(c.close + Math.abs(c.close - c.low) * 2.5, pair.precision),
      });
      lastSignalIdx = i;
    } else if (bearTrigger) {
      const conditions: string[] = [`مؤشر RSI(14) عند ${rsi.toFixed(1)}`];
      if (bearCross) conditions.push('تقاطع هابط لخط MACD أسفل خط الإشارة (Signal).');
      if (rsi > 66) conditions.push('رفض سعري من منطقة تشبع شرائي مع شمعة هابطة.');
      if (nearResistance && resistancePrice !== null) {
        conditions.push(`اختبار منطقة مقاومة محورية (${formatPrice(resistancePrice, symbol)}).`);
      }

      signals.push({
        id: `classic-short-${c.time}`,
        time: c.time,
        price: c.close,
        side: 'short',
        school: 'classic',
        titleAr: bearCross ? 'تقاطع MACD هابط' : 'تشبع شرائي على RSI',
        summaryAr:
          'ظهرت إشارة بيع كلاسيكية بسبب ضعف الزخم الصاعد وتقاطع MACD أو بلوغ RSI مستويات تشبع شرائي، ما يرفع احتمال تصحيح هابط.',
        technicalConditionsAr: conditions,
        fundamentalContextAr: getFundamentalNote(pair.category, 'short'),
        confidence: bearCross && (nearResistance || rsi > 58) ? 'high' : 'medium',
        suggestedInvalidation: roundPrice(Math.max(c.high, candles[i - 1]!.high) * 1.004, pair.precision),
        suggestedTarget: roundPrice(c.close - Math.abs(c.high - c.close) * 2.5, pair.precision),
      });
      lastSignalIdx = i;
    }
  }

  const lastRsi = rsiSeries[candles.length - 1] ?? null;
  const lastMacd = macdSeries[macdSeries.length - 1] ?? null;

  return {
    signals: signals.slice(-6),
    zoneLines,
    activeRsi: lastRsi,
    activeMacd: lastMacd,
    fibLevels: null,
  };
}

function runSmcIctSchool(candles: readonly CandlePoint[], symbol: string): SignalEngineOutput {
  const pair = getPairBySymbol(symbol);
  const windowStart = Math.max(0, candles.length - 55);
  const recent = candles.slice(windowStart);

  let swingHigh = recent[0]!.high;
  let swingLow = recent[0]!.low;
  let highIdx = 0;
  let lowIdx = 0;

  recent.forEach((c, idx) => {
    if (c.high > swingHigh) {
      swingHigh = c.high;
      highIdx = idx;
    }
    if (c.low < swingLow) {
      swingLow = c.low;
      lowIdx = idx;
    }
  });

  const range = Math.max(swingHigh - swingLow, 1e-9);
  const bullishImpulse = highIdx > lowIdx;

  // Fibonacci OTE (Optimal Trade Entry): 0.618 / 0.705 / 0.786 retracement
  const fibLevels = bullishImpulse
    ? {
        level618: roundPrice(swingHigh - range * 0.618, pair.precision),
        level705: roundPrice(swingHigh - range * 0.705, pair.precision),
        level786: roundPrice(swingHigh - range * 0.786, pair.precision),
        direction: 'bullish' as const,
      }
    : {
        level618: roundPrice(swingLow + range * 0.618, pair.precision),
        level705: roundPrice(swingLow + range * 0.705, pair.precision),
        level786: roundPrice(swingLow + range * 0.786, pair.precision),
        direction: 'bearish' as const,
      };

  const zoneLines: SignalZoneLine[] = [
    { id: 'fib-618', price: fibLevels.level618, color: '#38BDF8', title: 'Fib 0.618', dashed: true },
    { id: 'fib-705', price: fibLevels.level705, color: '#F59E0B', title: 'OTE 0.705', dashed: true },
    { id: 'fib-786', price: fibLevels.level786, color: '#94A3B8', title: 'Fib 0.786', dashed: true },
  ];

  const signals: EducationalSignal[] = [];
  let lastIdx = -99;

  for (let i = 10; i < candles.length - 1; i++) {
    if (i - lastIdx < 7) continue;
    const prev2 = candles[i - 2]!;
    const prev = candles[i - 1]!;
    const curr = candles[i]!;

    // 1. Fair Value Gap (FVG) detection
    const bullFvg = curr.low > prev2.high && prev.close > prev.open;
    const bearFvg = curr.high < prev2.low && prev.close < prev.open;

    // 2. Liquidity Sweep detection against prior 8-candle range
    const priorSlice = candles.slice(Math.max(0, i - 9), i);
    const localMin = Math.min(...priorSlice.map((p) => p.low));
    const localMax = Math.max(...priorSlice.map((p) => p.high));
    const bullSweep = curr.low < localMin && curr.close > localMin && curr.close > curr.open;
    const bearSweep = curr.high > localMax && curr.close < localMax && curr.close < curr.open;

    // 3. Order Block proxy (opposing candle before displacement)
    const inOteZone =
      curr.close >= Math.min(fibLevels.level618, fibLevels.level786) &&
      curr.close <= Math.max(fibLevels.level618, fibLevels.level786);

    if (bullFvg || bullSweep) {
      const obPrice = prev2.close < prev2.open ? prev2.low : prev.low;
      const conditions: string[] = [];
      if (bullSweep) {
        conditions.push(`سحب سيولة أسفل القاع المحلي (${formatPrice(localMin, symbol)}) ثم إغلاق صاعد داخله.`);
      }
      if (bullFvg) {
        conditions.push(
          `تشكّل فجوة قيمة عادلة صاعدة (Bullish FVG) بين ${formatPrice(prev2.high, symbol)} و ${formatPrice(curr.low, symbol)}.`
        );
      }
      conditions.push(`كتلة أوامر شرائية (Bullish Order Block) مرشحة قرب ${formatPrice(obPrice, symbol)}.`);
      if (inOteZone) {
        conditions.push(`التفاعل حدث داخل منطقة الدخول المثالي فيبوناتشي OTE (0.618–0.786).`);
      }

      signals.push({
        id: `smc-long-${curr.time}`,
        time: curr.time,
        price: curr.close,
        side: 'long',
        school: 'smc',
        titleAr: bullSweep ? 'سحب سيولة صاعد (Sweep)' : 'فجوة FVG + Order Block',
        summaryAr: bullSweep
          ? 'قام السعر بكسر قاع واضح لسحب سيولة أوامر وقف الخسارة ثم عاد للإغلاق أعلاه بزخم، وهو سلوك مؤسسي كلاسيكي في منهجية ICT/SMC.'
          : 'أظهرت الشموع اندفاعاً مؤسسياً (Displacement) خلف وراءه فجوة قيمة عادلة FVG، مما يجعل منطقة Order Block أسفلها هدفاً مهماً لإعادة الاختبار الصاعد.',
        technicalConditionsAr: conditions,
        fundamentalContextAr: getFundamentalNote(pair.category, 'long'),
        confidence: bullSweep && bullFvg ? 'high' : inOteZone ? 'high' : 'medium',
        suggestedInvalidation: roundPrice(Math.min(curr.low, prev.low) * 0.996, pair.precision),
        suggestedTarget: roundPrice(swingHigh, pair.precision),
      });
      lastIdx = i;
    } else if (bearFvg || bearSweep) {
      const obPrice = prev2.close > prev2.open ? prev2.high : prev.high;
      const conditions: string[] = [];
      if (bearSweep) {
        conditions.push(`سحب سيولة أعلى القمة المحلية (${formatPrice(localMax, symbol)}) ثم إغلاق هابط أسفلها.`);
      }
      if (bearFvg) {
        conditions.push(
          `تشكّل فجوة قيمة عادلة هابطة (Bearish FVG) بين ${formatPrice(curr.high, symbol)} و ${formatPrice(prev2.low, symbol)}.`
        );
      }
      conditions.push(`كتلة أوامر بيعية (Bearish Order Block) مرشحة قرب ${formatPrice(obPrice, symbol)}.`);
      if (inOteZone) {
        conditions.push(`توافق السعر مع منطقة فيبوناتشي الذهبية OTE (0.618–0.786).`);
      }

      signals.push({
        id: `smc-short-${curr.time}`,
        time: curr.time,
        price: curr.close,
        side: 'short',
        school: 'smc',
        titleAr: bearSweep ? 'سحب سيولة هابط (BSL Sweep)' : 'فجوة FVG هابطة + OB',
        summaryAr: bearSweep
          ? 'تم اصطياد السيولة أعلى القمة السابقة (Buy-Side Liquidity) ثم تلا ذلك رفض بيعي سريع، ما يرجح تحول الهيكل نحو الهبوط.'
          : 'دفع بيعي قوي أحدث فجوة قيمة عادلة (FVG) أسفل كتلة الأوامر البيعية، ما يشير لسيطرة صناع السوق على العرض.',
        technicalConditionsAr: conditions,
        fundamentalContextAr: getFundamentalNote(pair.category, 'short'),
        confidence: bearSweep && bearFvg ? 'high' : inOteZone ? 'high' : 'medium',
        suggestedInvalidation: roundPrice(Math.max(curr.high, prev.high) * 1.004, pair.precision),
        suggestedTarget: roundPrice(swingLow, pair.precision),
      });
      lastIdx = i;
    }
  }

  return {
    signals: signals.slice(-6),
    zoneLines,
    activeRsi: null,
    activeMacd: null,
    fibLevels,
  };
}

function runSupplyDemandElliott(
  candles: readonly CandlePoint[],
  symbol: string
): SignalEngineOutput {
  const pair = getPairBySymbol(symbol);
  const pivots = findPivotIndices(candles, 3);
  const zoneLines: SignalZoneLine[] = [];
  const signals: EducationalSignal[] = [];

  let demandZone: number | null = null;
  let supplyZone: number | null = null;
  let lastIdx = -99;

  for (let i = 6; i < candles.length - 1; i++) {
    const base = candles[i - 1]!;
    const impulse = candles[i]!;
    const avgRange =
      candles
        .slice(i - 6, i - 1)
        .reduce((acc, c) => acc + Math.max(c.high - c.low, 1e-9), 0) / 5;
    const baseRange = Math.max(base.high - base.low, 1e-9);
    const impulseBody = Math.abs(impulse.close - impulse.open);

    // Tight base followed by strong displacement candle
    const isStrongDeparture = baseRange < avgRange * 1.05 && impulseBody > avgRange * 1.35;
    if (!isStrongDeparture || i - lastIdx < 8) continue;

    if (impulse.close > impulse.open) {
      demandZone = base.low;
      const isWave3Style = candles[i - 2]!.low > (candles[Math.max(0, i - 8)]!.low);
      signals.push({
        id: `sd-demand-${impulse.time}`,
        time: impulse.time,
        price: impulse.close,
        side: 'long',
        school: 'supply_demand',
        titleAr: isWave3Style ? 'منطقة طلب + موجة دافعة (Wave 3)' : 'منطقة طلب (DBR)',
        summaryAr:
          'تكونت منطقة طلب واضحة بعد تجميع ضيق (Base) أعقبه انفجار سعري صاعد قوي، ما يدل على اختلال واضح لصالح المشترين وعدم توازن في الأوامر.',
        technicalConditionsAr: [
          `شمعة قاعدة هادئة أعقبتها شمعة خروج صاعدة أقوى بمقدار ${(impulseBody / avgRange).toFixed(1)}× من متوسط التذبذب.`,
          `منطقة الطلب المرجعية تبدأ قرب ${formatPrice(base.low, symbol)} – ${formatPrice(base.high, symbol)}.`,
          isWave3Style
            ? 'البنية الموجية تُظهر قاعاً أعلى من سابقه بما يتوافق مع سلوك موجة إليوت الدافعة (Wave 3 / C).'
            : 'انتهاء تصحيح جانبي وبداية انطلاقة سعرية جديدة.',
        ],
        fundamentalContextAr: getFundamentalNote(pair.category, 'long'),
        confidence: isWave3Style ? 'high' : 'medium',
        suggestedInvalidation: roundPrice(base.low * 0.996, pair.precision),
        suggestedTarget: roundPrice(impulse.close + impulseBody * 2.2, pair.precision),
      });
      lastIdx = i;
    } else if (impulse.close < impulse.open) {
      supplyZone = base.high;
      const isCorrectivePeak = pivots.highs.some((p) => Math.abs(p - i) <= 4);
      signals.push({
        id: `sd-supply-${impulse.time}`,
        time: impulse.time,
        price: impulse.close,
        side: 'short',
        school: 'supply_demand',
        titleAr: isCorrectivePeak ? 'منطقة عرض + نهاية موجة B/5' : 'منطقة عرض (RBD)',
        summaryAr:
          'رُصدت منطقة عرض قوية إثر هبوط حاد من قاعدة تذبذب ضيقة، وهو ما يشير إلى استنزاف الطلب وبداية سيطرة البائعين ضمن موجة هابطة جديدة.',
        technicalConditionsAr: [
          `انطلاقة بيعية قوية بحجم جسم يعادل ${(impulseBody / avgRange).toFixed(1)}× من المتوسط.`,
          `نطاق العرض المرجعي يقع قرب ${formatPrice(base.low, symbol)} – ${formatPrice(base.high, symbol)}.`,
          isCorrectivePeak
            ? 'تتزامن الإشارة مع قمة موجية مرشحة لبدء تصحيح إليوت هابط (A-B-C).'
            : 'كسر توازن السعر نحو الأسفل مع فائض في أوامر البيع.',
        ],
        fundamentalContextAr: getFundamentalNote(pair.category, 'short'),
        confidence: isCorrectivePeak ? 'high' : 'medium',
        suggestedInvalidation: roundPrice(base.high * 1.004, pair.precision),
        suggestedTarget: roundPrice(impulse.close - impulseBody * 2.2, pair.precision),
      });
      lastIdx = i;
    }
  }

  if (demandZone !== null) {
    zoneLines.push({
      id: 'sd-demand-line',
      price: demandZone,
      color: '#10B981',
      title: 'منطقة طلب',
      dashed: true,
    });
  }
  if (supplyZone !== null) {
    zoneLines.push({
      id: 'sd-supply-line',
      price: supplyZone,
      color: '#F43F5E',
      title: 'منطقة عرض',
      dashed: true,
    });
  }

  return {
    signals: signals.slice(-6),
    zoneLines,
    activeRsi: null,
    activeMacd: null,
    fibLevels: null,
  };
}

export function runSignalEngine(
  candles: readonly CandlePoint[],
  school: SignalSchool,
  symbol: string
): SignalEngineOutput {
  if (school === 'none' || candles.length < 25) {
    return emptyOutput();
  }

  try {
    if (school === 'classic') return runClassicSchool(candles, symbol);
    if (school === 'smc') return runSmcIctSchool(candles, symbol);
    return runSupplyDemandElliott(candles, symbol);
  } catch (err) {
    console.warn('[SignalEngine] Evaluation skipped safely:', err);
    return emptyOutput();
  }
}

export const SIGNAL_SCHOOL_META: readonly {
  id: SignalSchool;
  labelAr: string;
  shortAr: string;
  descriptionAr: string;
}[] = [
  {
    id: 'classic',
    labelAr: 'التحليل الكلاسيكي',
    shortAr: 'كلاسيكي',
    descriptionAr: 'دعوم ومقاومات + مؤشر القوة النسبية RSI + تقاطعات MACD',
  },
  {
    id: 'smc',
    labelAr: 'مدارس SMC & ICT',
    shortAr: 'SMC / ICT',
    descriptionAr: 'سحب السيولة + Order Blocks + فجوات FVG + فيبوناتشي 0.618 / 0.705 / 0.786',
  },
  {
    id: 'supply_demand',
    labelAr: 'العرض والطلب وموجات إليوت',
    shortAr: 'عرض/طلب وإليوت',
    descriptionAr: 'مناطق الطلب (DBR) والعرض (RBD) والموجات الدافعة والتصحيحية',
  },
  {
    id: 'none',
    labelAr: 'إيقاف الإشارات',
    shortAr: 'إيقاف',
    descriptionAr: 'عرض الشارت نظيفاً دون علامات تعليمية',
  },
] as const;
