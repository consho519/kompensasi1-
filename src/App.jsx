import React, { useState, useMemo } from 'react';
import { parseExcelFile } from './utils/excelParser';
import ReportTable from './components/ReportTable';
import * as XLSX from 'xlsx';

function App() {
  const [loading, setLoading] = useState(false);
  const [dataStats, setDataStats] = useState(null);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('OLI');
  const [activeMonth, setActiveMonth] = useState('ALL');

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setLoading(true);
    setError(null);
    setDataStats(null);
    setActiveMonth('ALL');

    try {
      const result = await parseExcelFile(file);
      setDataStats({
        fileName: file.name,
        total: result.totalRows,
        oliData: result.oliData,
        spData: result.spData,
        oliCount: result.oliData.length,
        spCount: result.spData.length
      });
    } catch (err) {
      console.error(err);
      setError("Gagal memproses file. Pastikan formatnya adalah Excel (.xls atau .xlsx).");
    } finally {
      setLoading(false);
    }
  };

  const handleExportExcel = () => {
    if (!dataStats) return;

    // Group both Oli and SP by month
    const groupedByMonth = {};

    const groupData = (data, type) => {
      data.forEach(r => {
         const m = r.monthYear || 'Tanpa Tanggal';
         if (!groupedByMonth[m]) groupedByMonth[m] = { OLI: [], SP: [] };
         if (type === 'OLI') groupedByMonth[m].OLI.push(r);
         else groupedByMonth[m].SP.push(r);
      });
    };

    groupData(dataStats.oliData, 'OLI');
    groupData(dataStats.spData, 'SPARE PART');

    const wb = XLSX.utils.book_new();
    
    // Sort months chronologically
    const monthOrder = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    const sortedMonths = Object.keys(groupedByMonth).sort((a, b) => {
      if (a === 'Tanpa Tanggal') return 1;
      if (b === 'Tanpa Tanggal') return -1;
      const [monthA, yearA] = a.split(' ');
      const [monthB, yearB] = b.split(' ');
      
      if (yearA !== yearB) {
         return parseInt(yearA) - parseInt(yearB);
      }
      return monthOrder.indexOf(monthA) - monthOrder.indexOf(monthB);
    });

    sortedMonths.forEach(month => {
       const monthData = groupedByMonth[month];
       const wsData = [];
       const merges = [];
       let currentRow = 0;

       const appendTable = (data, isOli) => {
         if (!data || data.length === 0) return; 
         
         const title = isOli ? "DATA OLI" : "DATA SPARE PART";
         wsData.push([title]); 
         merges.push({ s: {r: currentRow, c: 0}, e: {r: currentRow, c: 6} });
         currentRow += 1;

         const perItemHeader = isOli ? 'HARGA SPESIAL PER BOTOL' : 'HARGA SPESIAL PER PCS';
         
         wsData.push(["INFO BARANG", "", "", "", "", "", "", "SEBELUM PPN", "", "", "", "HARGA BELI SPESIAL + PPN", "", "", "HED", "HARGA NORMAL", "", "HARGA SPESIAL", "", "SELISIH", ""]);
         wsData.push(["TGL INV", "NOMOR DPACK", "NOMOR URUT IS", "TGL INPUT IS", "Part No", "Part Name", "QTY", "HARGA BELI SPESIAL SBLM PPN", "HARGA BELI NORMAL SBLM PPN", "SELISIH HARGA RP SEBELUM PPN", "TOTAL SELISIH RP", perItemHeader, "PER LINE", "PER INV", "HED Mei-Des 2025", "DISCOUNT %", "DISCOUNT RUPIAH", "DISCOUNT %", "DISCOUNT RUPIAH", "DISCOUNT %", "HARGA RUPIAH"]);
         
         merges.push(
           { s: {r: currentRow, c:0}, e: {r: currentRow, c:6} }, 
           { s: {r: currentRow, c:7}, e: {r: currentRow, c:10} }, 
           { s: {r: currentRow, c:11}, e: {r: currentRow, c:13} }, 
           { s: {r: currentRow, c:14}, e: {r: currentRow, c:14} }, 
           { s: {r: currentRow, c:15}, e: {r: currentRow, c:16} }, 
           { s: {r: currentRow, c:17}, e: {r: currentRow, c:18} }, 
           { s: {r: currentRow, c:19}, e: {r: currentRow, c:20} }
         );
         currentRow += 2;

         let i = 0;
         while (i < data.length) {
           const currentInvoice = data[i].noDpack;
           let j = i;
           
           while (j < data.length && data[j].noDpack === currentInvoice) {
             j++;
           }
           const span = j - i;
           
           if (span > 1) {
             merges.push({
               s: { r: currentRow, c: 13 },
               e: { r: currentRow + span - 1, c: 13 }
             });
           }

           for (let k = i; k < j; k++) {
              const r = data[k];
              wsData.push([
                r.tglInv, r.noDpack, r.noUrutIs, r.tglInputIs, r.partNo, r.partName, r.qty,
                r.hargaSpesialSblmPPN, r.hargaNormalSblmPPN, r.selisihSblmPPN, r.totalSelisih,
                r.hargaSpesialPerBotol, r.perLine, 
                k === i ? r.perInv : "",
                r.hed,
                r.discountNormalPct, r.discountNormalRp, r.discountSpesialPct, r.discountSpesialRp,
                r.selisihDiscountPct, r.selisihDiscountRp
              ]);
           }

           currentRow += span;
           i = j;
         }
       };

       appendTable(monthData.OLI, true);
       
       if (monthData.OLI && monthData.OLI.length > 0 && monthData.SP && monthData.SP.length > 0) {
         // Beri jeda 5 baris kosong
         for(let i = 0; i < 5; i++) {
           wsData.push([]);
           currentRow += 1;
         }
       }
       
       appendTable(monthData.SP, false);

       if (wsData.length > 0) {
         const ws = XLSX.utils.aoa_to_sheet(wsData);
         ws['!merges'] = merges;
         const sheetName = month.substring(0, 31).replace(/[\\/?*\[\]]/g, '');
         XLSX.utils.book_append_sheet(wb, ws, sheetName);
       }
    });

    XLSX.writeFile(wb, `Laporan_Kompensasi_Gabungan.xlsx`);
  };

  const currentData = activeTab === 'OLI' ? dataStats?.oliData : dataStats?.spData;
  
  const availableMonths = useMemo(() => {
    if (!currentData) return [];
    const months = new Set(currentData.map(d => d.monthYear));
    return Array.from(months).sort();
  }, [currentData]);

  const filteredData = useMemo(() => {
    if (!currentData) return [];
    if (activeMonth === 'ALL') return currentData;
    return currentData.filter(d => d.monthYear === activeMonth);
  }, [currentData, activeMonth]);

  return (
    <div className="w-full min-h-screen bg-gray-50 p-2 sm:p-4 font-sans text-gray-800">
      
      {/* HEADER SECTION - ONE ROW */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white border border-gray-200 rounded-lg p-3 sm:p-4 shadow-sm mb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 leading-tight">Kompensasi 1%</h1>
          <p className="text-gray-500 text-xs mt-1">Analisa Data PO Shipment Sparepart & Oli</p>
        </div>
        
        <div className="mt-3 md:mt-0 flex items-center gap-3">
          {loading && <span className="text-sm font-medium text-blue-600 animate-pulse">Memproses...</span>}
          <label className="cursor-pointer px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-md shadow-sm transition-colors whitespace-nowrap flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            Upload Excel
            <input 
              type="file" 
              className="hidden" 
              accept=".xls,.xlsx" 
              onChange={handleFileUpload} 
              disabled={loading}
            />
          </label>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-md shadow-sm">
          {error}
        </div>
      )}

      {/* DATA SECTION */}
      {dataStats && !loading && (
        <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-3 sm:p-4">
          
          {/* COMPACT STATS ROW */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
            <div className="bg-gray-50 border border-gray-200 rounded p-2 px-3 flex flex-col justify-center">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">File Diproses</span>
              <span className="text-xs font-semibold text-gray-800 truncate" title={dataStats.fileName}>{dataStats.fileName}</span>
            </div>
            <div className="bg-gray-50 border border-gray-200 rounded p-2 px-3 flex flex-col justify-center">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Total Baris</span>
              <span className="text-lg font-extrabold text-gray-900 leading-none">{dataStats.total}</span>
            </div>
            <div 
              className={`rounded p-2 px-3 flex flex-col justify-center cursor-pointer transition-colors border ${activeTab === 'SPARE PART' ? 'bg-blue-50 border-blue-400' : 'bg-gray-50 border-gray-200 hover:bg-gray-100'}`}
              onClick={() => {setActiveTab('SPARE PART'); setActiveMonth('ALL');}}
            >
              <span className={`text-[10px] font-bold uppercase tracking-wider ${activeTab === 'SPARE PART' ? 'text-blue-700' : 'text-gray-500'}`}>Total Spare Part</span>
              <span className={`text-lg font-extrabold leading-none ${activeTab === 'SPARE PART' ? 'text-blue-800' : 'text-gray-900'}`}>{dataStats.spCount}</span>
            </div>
            <div 
              className={`rounded p-2 px-3 flex flex-col justify-center cursor-pointer transition-colors border ${activeTab === 'OLI' ? 'bg-amber-50 border-amber-400' : 'bg-gray-50 border-gray-200 hover:bg-gray-100'}`}
              onClick={() => {setActiveTab('OLI'); setActiveMonth('ALL');}}
            >
              <span className={`text-[10px] font-bold uppercase tracking-wider ${activeTab === 'OLI' ? 'text-amber-700' : 'text-gray-500'}`}>Total Oli</span>
              <span className={`text-lg font-extrabold leading-none ${activeTab === 'OLI' ? 'text-amber-800' : 'text-gray-900'}`}>{dataStats.oliCount}</span>
            </div>
          </div>

          {/* TABLE CONTROLS */}
          <div className="flex flex-col sm:flex-row justify-between items-center gap-3 pt-3 border-t border-gray-100 mb-3">
            <div className="flex gap-2 w-full sm:w-auto">
              <button 
                className={`flex-1 sm:flex-none px-4 py-1.5 text-xs font-bold rounded shadow-sm transition-colors ${activeTab === 'OLI' ? 'bg-amber-500 text-white border border-amber-600' : 'bg-white text-gray-600 border border-gray-300 hover:bg-gray-50'}`}
                onClick={() => {setActiveTab('OLI'); setActiveMonth('ALL');}}
              >
                Tabel Oli
              </button>
              <button 
                className={`flex-1 sm:flex-none px-4 py-1.5 text-xs font-bold rounded shadow-sm transition-colors ${activeTab === 'SPARE PART' ? 'bg-blue-600 text-white border border-blue-700' : 'bg-white text-gray-600 border border-gray-300 hover:bg-gray-50'}`}
                onClick={() => {setActiveTab('SPARE PART'); setActiveMonth('ALL');}}
              >
                Tabel Spare Part
              </button>
            </div>
            
            <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
              <select 
                value={activeMonth} 
                onChange={(e) => setActiveMonth(e.target.value)}
                className="px-2 py-1.5 text-xs font-medium border border-gray-300 rounded shadow-sm bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
              >
                <option value="ALL">Semua Bulan</option>
                {availableMonths.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
              
              <button 
                className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-bold rounded shadow-sm transition-colors border border-green-700 whitespace-nowrap flex items-center gap-1"
                onClick={handleExportExcel}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
                Export Excel
              </button>
            </div>
          </div>
          
          <ReportTable data={filteredData} categoryTitle={`${activeTab} ${activeMonth !== 'ALL' ? '- ' + activeMonth : ''}`} />
        </div>
      )}
    </div>
  );
}

export default App;
