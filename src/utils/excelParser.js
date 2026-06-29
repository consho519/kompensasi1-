import * as XLSX from 'xlsx';

export const parseExcelFile = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        // Menggunakan cellDates: true agar tanggal terbaca sebagai Object Date
        const workbook = XLSX.read(data, { type: 'array', cellDates: true });
        
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

        const perInvMap = {};
        
        const processedData = jsonData.map(row => {
          const orderNo = String(row['Your Order No.'] || row['Your Order No'] || '').trim().toUpperCase();
          const partNameRaw = String(row['Part Name'] || '').trim().toUpperCase();
          const cleanPartName = partNameRaw.replace(/[-\s]/g, "");

          const isOli = orderNo.includes("PSO") && !cleanPartName.includes("YTUBE");
          const category = isOli ? 'OLI' : 'SPARE PART';

          // Pemrosesan Tanggal untuk Grouping per Bulan
          let tglInvVal = row['TGL INV'];
          let monthYear = "Tanpa Tanggal";
          let tglInvRaw = String(tglInvVal || '');

          if (tglInvVal instanceof Date && !isNaN(tglInvVal)) {
            const months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
            monthYear = `${months[tglInvVal.getMonth()]} ${tglInvVal.getFullYear()}`;
            tglInvRaw = `${("0" + tglInvVal.getDate()).slice(-2)}/${("0" + (tglInvVal.getMonth() + 1)).slice(-2)}/${tglInvVal.getFullYear()}`;
          } else if (typeof tglInvVal === 'string' && tglInvVal.length > 5) {
            // Fallback parsing string (jika format text di excel)
            const d = new Date(tglInvVal);
            if (!isNaN(d)) {
              const months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
              monthYear = `${months[d.getMonth()]} ${d.getFullYear()}`;
              tglInvRaw = `${("0" + d.getDate()).slice(-2)}/${("0" + (d.getMonth() + 1)).slice(-2)}/${d.getFullYear()}`;
            }
          }

          const noDpack = String(row['Invoice No.'] || '');
          const partNo = String(row['Print Part No.'] || '');
          const partName = String(row['Part Name'] || '');
          
          const parseNum = (val) => {
             if (!val) return 0;
             if (typeof val === 'number') return val;
             let s = String(val).replace(/,/g, "");
             let n = parseFloat(s);
             return isNaN(n) ? 0 : n;
          };

          const qty = parseNum(row['Invoiced Qty']);
          const hargaNormalSblmPPN = parseNum(row['HARGA NORMAL']);
          const hargaSpesialSblmPPN = parseNum(row['Selling Price']);
          const hed = parseNum(row['Retail Price']);

          const selisihSblmPPN = hargaNormalSblmPPN - hargaSpesialSblmPPN;
          const totalSelisih = selisihSblmPPN * qty;
          
          const hargaSpesialPerBotol = hargaSpesialSblmPPN * 1.11;
          const perLine = hargaSpesialPerBotol * qty;

          if (noDpack) {
            perInvMap[noDpack] = (perInvMap[noDpack] || 0) + perLine;
          }

          const hargaNormalStlhPPN = hargaNormalSblmPPN * 1.11;
          const discountNormalRp = hed - hargaNormalStlhPPN;
          const discountNormalPct = hed > 0 ? (discountNormalRp / hed) : 0;

          const discountSpesialRp = hed - hargaSpesialPerBotol;
          const discountSpesialPct = hed > 0 ? (discountSpesialRp / hed) : 0;

          const selisihDiscountPct = discountSpesialPct - discountNormalPct;
          const selisihDiscountRp = discountSpesialRp - discountNormalRp;

          return {
            category,
            monthYear,
            tglInv: tglInvRaw,
            noDpack,
            noUrutIs: '', 
            tglInputIs: '', 
            partNo,
            partName,
            qty,
            hargaSpesialSblmPPN,
            hargaNormalSblmPPN,
            selisihSblmPPN,
            totalSelisih,
            hargaSpesialPerBotol,
            perLine,
            perInv: 0, 
            hed,
            discountNormalPct,
            discountNormalRp,
            discountSpesialPct,
            discountSpesialRp,
            selisihDiscountPct,
            selisihDiscountRp
          };
        });

        const oliData = [];
        const spData = [];

        processedData.forEach(row => {
            if (row.noDpack) {
              row.perInv = perInvMap[row.noDpack];
            }
            if (row.category === 'OLI') oliData.push(row);
            else spData.push(row);
        });

        resolve({ oliData, spData, totalRows: jsonData.length });
      } catch (error) {
        reject(error);
      }
    };

    reader.onerror = (error) => reject(error);
    reader.readAsArrayBuffer(file);
  });
};
