// Asks the host for the bytes of the PDF: a view may not read the folder of the file.
export function receivePdf(send, win = window) {
  return new Promise((resolve) => {
    const take = ({ data }) => {
      if (data.type !== 'pdf') return;
      win.removeEventListener('message', take);
      resolve(data.data);
    };
    win.addEventListener('message', take);
    send({ type: 'load' });
  });
}
