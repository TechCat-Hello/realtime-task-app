import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";

function Footer() {
  return (
    <Typography
      component="footer"
      variant="body2"
      align="center"
      sx={{ mt: 3, mb: 1, color: "#37474f" }}
    >
      © 2025–{new Date().getFullYear()} TechCat ・{" "}
      <Link
        href="https://github.com/TechCat-Hello/realtime-task-app"
        target="_blank"
        rel="noopener noreferrer"
        color="inherit"
      >
        GitHub
      </Link>
    </Typography>
  );
}

export default Footer;
