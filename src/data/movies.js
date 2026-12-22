const RAW = [
  '3 Idiots', 'Hera Pheri', 'Phir Hera Pheri', 'Bhool Bhulaiyaa', 'Welcome',
  'Dhol', 'Chup Chup Ke', 'Golmaal', 'Golmaal Returns', 'Dhamaal',
  'Housefull', 'Chennai Express', 'Om Shanti Om', 'Dangal', 'PK',
  'Munna Bhai M.B.B.S.', 'Lage Raho Munna Bhai', 'Andaz Apna Apna', 'Sholay', 'Don',
  'Don 2', 'Dilwale Dulhania Le Jayenge', 'Kuch Kuch Hota Hai', 'Kabhi Khushi Kabhie Gham', 'Jab We Met',
  'Yeh Jawaani Hai Deewani', 'Zindagi Na Milegi Dobara', 'Bajrangi Bhaijaan', 'Chhichhore', 'Stree',
  'Dream Girl', 'Bhool Bhulaiyaa 2', 'Pushpa', 'RRR', 'KGF',
  'Jawan', 'Pathaan', 'Animal', 'Koi Mil Gaya', 'Main Hoon Na',
  'Drishyam', 'Bhagam Bhag', 'De Dana Dan', 'Partner', 'Hungama',
  'Garam Masala', 'Fukrey', 'Bareilly Ki Barfi', 'Badhaai Ho', 'Stree 2',
  'Dilwale', 'Krrish', 'Ghajini', 'Gadar', 'Lagaan',
  'Dhoom', 'Kabir Singh', 'Baahubali', 'Race', 'Singham',
];

export const DEFAULT_MOVIES = RAW.map((title, i) => ({ id: `m${i + 1}`, no: i + 1, title, used: false }));
