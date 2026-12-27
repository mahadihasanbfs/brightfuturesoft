import { Outlet, useLocation } from "react-router-dom";
import Footer from "../shared/Footer/Footer";
import Header from "../shared/Header/Header";
import CopyrightBar from "../shared/CopyrightBar/CopyrightBar";
import WhatsAppChat from "../shared/WhatsAppChat/WhatsAppChat";

// On phones the sign-in page is a clean single screen: no website header, footer or chat button.
const Main = () => {
      const { pathname } = useLocation();
      const bare = pathname === "/sign_in" ? "bare-phone" : "";
      return (
            <div className={`public-site ${bare}`}>
                  <div className="bare-hide"><WhatsAppChat /></div>
                  <div className="bare-hide">
                        <Header />
                  </div>
                  <div className="pt-6 bare-body"><Outlet /></div>
                  <div className="bare-hide"><Footer /></div>
                  <div className="bare-hide"><CopyrightBar /></div>
            </div>
      );
};

export default Main;
