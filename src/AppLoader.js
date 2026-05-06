import { SyncLoader } from 'react-spinners';

const Loader = ({ message = "Loading..." }) => (
  <>
    <div className="transparent-background flex-col">
      <SyncLoader color="#FFFFFF" />
      <div className='mt-4'>{message}</div>
    </div>
  </>
);

export default Loader;

