from fastapi import APIRouter, HTTPException, UploadFile, File, Depends, Form
from fastapi.responses import StreamingResponse
from typing import List, Optional
from database import get_db
from datetime import datetime
from bson import ObjectId
from routes.admin import verify_token
import uuid
from pathlib import Path
from io import BytesIO

# PDF Generation imports
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib import colors
from reportlab.lib.units import inch, cm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Image as RLImage
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER
from reportlab.pdfgen import canvas

router = APIRouter(prefix="/api/certificates", tags=["certificates"])
db = get_db()

# Upload directory
UPLOAD_DIR = Path("/app/frontend/public/uploads/certificates")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

@router.get("/template", response_model=dict)
async def get_certificate_template():
    """
    Get certificate template settings
    """
    try:
        template = await db.certificate_templates.find_one()
        if not template:
            # Create default template
            default_template = {
                "backgroundUrl": "",
                "logoUrl": "",
                "signatureUrl": "",
                "signerName": "Director NEWME CLASS",
                "signerTitle": "Direktur",
                "titleText": "SERTIFIKAT",
                "subtitleText": "Diberikan kepada",
                "completionText": "Telah berhasil menyelesaikan",
                "dateFormat": "DD MMMM YYYY",
                "textColor": "#000000",
                "accentColor": "#FFD700",
                "createdAt": datetime.utcnow()
            }
            result = await db.certificate_templates.insert_one(default_template)
            template = await db.certificate_templates.find_one({"_id": result.inserted_id})
        
        template["_id"] = str(template["_id"])
        return template
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.put("/template", response_model=dict)
async def update_certificate_template(
    signerName: Optional[str] = Form(None),
    signerTitle: Optional[str] = Form(None),
    titleText: Optional[str] = Form(None),
    subtitleText: Optional[str] = Form(None),
    completionText: Optional[str] = Form(None),
    textColor: Optional[str] = Form(None),
    accentColor: Optional[str] = Form(None),
    token_data: dict = Depends(verify_token)
):
    """
    Update certificate template (admin only)
    """
    try:
        update_data = {}
        
        if signerName is not None:
            update_data["signerName"] = signerName
        if signerTitle is not None:
            update_data["signerTitle"] = signerTitle
        if titleText is not None:
            update_data["titleText"] = titleText
        if subtitleText is not None:
            update_data["subtitleText"] = subtitleText
        if completionText is not None:
            update_data["completionText"] = completionText
        if textColor is not None:
            update_data["textColor"] = textColor
        if accentColor is not None:
            update_data["accentColor"] = accentColor
        
        update_data["updatedAt"] = datetime.utcnow()
        update_data["updatedBy"] = token_data["sub"]
        
        template = await db.certificate_templates.find_one()
        if template:
            await db.certificate_templates.update_one(
                {"_id": template["_id"]},
                {"$set": update_data}
            )
        else:
            update_data["createdAt"] = datetime.utcnow()
            await db.certificate_templates.insert_one(update_data)
        
        return {"success": True, "message": "Template updated successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.post("/template/upload/{asset_type}", response_model=dict)
async def upload_certificate_asset(
    asset_type: str,
    file: UploadFile = File(...),
    token_data: dict = Depends(verify_token)
):
    """
    Upload certificate assets (background, logo, signature)
    """
    try:
        allowed_types = ['background', 'logo', 'signature']
        if asset_type not in allowed_types:
            raise HTTPException(status_code=400, detail="Invalid asset type")
        
        allowed_extensions = {'png', 'jpg', 'jpeg', 'webp'}
        file_extension = file.filename.rsplit('.', 1)[1].lower() if '.' in file.filename else ''
        
        if file_extension not in allowed_extensions:
            raise HTTPException(status_code=400, detail="File type not allowed")
        
        unique_filename = f"cert_{asset_type}_{uuid.uuid4()}.{file_extension}"
        file_path = UPLOAD_DIR / unique_filename
        
        contents = await file.read()
        with open(file_path, 'wb') as f:
            f.write(contents)
        
        file_url = f"/uploads/certificates/{unique_filename}"
        
        # Update template
        field_map = {
            'background': 'backgroundUrl',
            'logo': 'logoUrl',
            'signature': 'signatureUrl'
        }
        
        template = await db.certificate_templates.find_one()
        if template:
            await db.certificate_templates.update_one(
                {"_id": template["_id"]},
                {"$set": {field_map[asset_type]: file_url, "updatedAt": datetime.utcnow()}}
            )
        
        return {"success": True, "url": file_url, "message": f"{asset_type} uploaded successfully"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.get("/issued", response_model=List[dict])
async def get_issued_certificates(
    skip: int = 0,
    limit: int = 50,
    token_data: dict = Depends(verify_token)
):
    """
    Get all issued certificates (admin only)
    """
    try:
        cursor = db.issued_certificates.find().skip(skip).limit(limit).sort("issuedAt", -1)
        certificates = await cursor.to_list(length=limit)
        
        for cert in certificates:
            cert["_id"] = str(cert["_id"])
        
        return certificates
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.post("/issue", response_model=dict)
async def issue_certificate(
    userId: str = Form(...),
    courseName: str = Form(...),
    completionDate: Optional[str] = Form(None),
    token_data: dict = Depends(verify_token)
):
    """
    Issue certificate to user (admin only)
    """
    try:
        # Get user info
        user = await db.registrations.find_one({"_id": ObjectId(userId)})
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        certificate_data = {
            "userId": userId,
            "userName": user.get("name"),
            "userEmail": user.get("email"),
            "courseName": courseName,
            "certificateNumber": f"NEWME-{datetime.utcnow().strftime('%Y%m%d')}-{uuid.uuid4().hex[:8].upper()}",
            "issuedAt": datetime.utcnow(),
            "completionDate": completionDate or datetime.utcnow().strftime("%Y-%m-%d"),
            "issuedBy": token_data["sub"]
        }
        
        result = await db.issued_certificates.insert_one(certificate_data)
        
        return {
            "success": True,
            "certificateId": str(result.inserted_id),
            "certificateNumber": certificate_data["certificateNumber"],
            "message": "Certificate issued successfully"
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.get("/verify/{certificate_number}", response_model=dict)
async def verify_certificate(certificate_number: str):
    """
    Verify certificate by number (public)
    """
    try:
        certificate = await db.issued_certificates.find_one({"certificateNumber": certificate_number})
        
        if not certificate:
            return {
                "valid": False,
                "message": "Certificate not found"
            }
        
        return {
            "valid": True,
            "userName": certificate.get("userName"),
            "courseName": certificate.get("courseName"),
            "issuedAt": certificate.get("issuedAt").isoformat() if certificate.get("issuedAt") else None,
            "completionDate": certificate.get("completionDate"),
            "certificateNumber": certificate_number
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")


def generate_certificate_pdf(certificate: dict, template: dict) -> BytesIO:
    """
    Generate PDF certificate
    """
    buffer = BytesIO()
    
    # Create landscape A4 PDF
    page_width, page_height = landscape(A4)
    c = canvas.Canvas(buffer, pagesize=landscape(A4))
    
    # Colors from template
    accent_color_hex = template.get("accentColor", "#FFD700")
    text_color_hex = template.get("textColor", "#000000")
    
    # Convert hex to RGB
    def hex_to_rgb(hex_color):
        hex_color = hex_color.lstrip('#')
        return tuple(int(hex_color[i:i+2], 16) / 255.0 for i in (0, 2, 4))
    
    accent_rgb = hex_to_rgb(accent_color_hex)
    text_rgb = hex_to_rgb(text_color_hex)
    
    # Background
    background_url = template.get("backgroundUrl")
    if background_url:
        try:
            bg_path = Path(f"/app/frontend/public{background_url}")
            if bg_path.exists():
                c.drawImage(str(bg_path), 0, 0, width=page_width, height=page_height)
        except:
            pass
    else:
        # Default elegant background
        c.setFillColorRGB(0.98, 0.98, 0.95)
        c.rect(0, 0, page_width, page_height, fill=1)
        
        # Border
        c.setStrokeColorRGB(*accent_rgb)
        c.setLineWidth(3)
        c.rect(30, 30, page_width - 60, page_height - 60, stroke=1, fill=0)
        
        # Inner border
        c.setLineWidth(1)
        c.rect(40, 40, page_width - 80, page_height - 80, stroke=1, fill=0)
    
    # Logo
    logo_url = template.get("logoUrl")
    if logo_url:
        try:
            logo_path = Path(f"/app/frontend/public{logo_url}")
            if logo_path.exists():
                c.drawImage(str(logo_path), page_width/2 - 40, page_height - 120, width=80, height=80, preserveAspectRatio=True)
        except:
            pass
    
    # Title
    title_text = template.get("titleText", "SERTIFIKAT")
    c.setFillColorRGB(*accent_rgb)
    c.setFont("Helvetica-Bold", 48)
    c.drawCentredString(page_width/2, page_height - 160, title_text)
    
    # Subtitle
    subtitle_text = template.get("subtitleText", "Diberikan kepada")
    c.setFillColorRGB(*text_rgb)
    c.setFont("Helvetica", 18)
    c.drawCentredString(page_width/2, page_height - 200, subtitle_text)
    
    # Recipient Name
    recipient_name = certificate.get("userName", "")
    c.setFillColorRGB(*text_rgb)
    c.setFont("Helvetica-Bold", 36)
    c.drawCentredString(page_width/2, page_height - 260, recipient_name)
    
    # Decorative line under name
    c.setStrokeColorRGB(*accent_rgb)
    c.setLineWidth(2)
    name_width = c.stringWidth(recipient_name, "Helvetica-Bold", 36)
    c.line(page_width/2 - name_width/2 - 20, page_height - 275, 
           page_width/2 + name_width/2 + 20, page_height - 275)
    
    # Completion text
    completion_text = template.get("completionText", "Telah berhasil menyelesaikan")
    c.setFillColorRGB(*text_rgb)
    c.setFont("Helvetica", 16)
    c.drawCentredString(page_width/2, page_height - 310, completion_text)
    
    # Course name
    course_name = certificate.get("courseName", "")
    c.setFont("Helvetica-Bold", 24)
    c.drawCentredString(page_width/2, page_height - 350, course_name)
    
    # Date
    completion_date = certificate.get("completionDate", "")
    if completion_date:
        c.setFont("Helvetica", 14)
        c.drawCentredString(page_width/2, page_height - 390, f"Pada tanggal: {completion_date}")
    
    # Certificate number
    cert_number = certificate.get("certificateNumber", "")
    c.setFont("Helvetica", 12)
    c.setFillColorRGB(0.5, 0.5, 0.5)
    c.drawCentredString(page_width/2, 80, f"No. Sertifikat: {cert_number}")
    
    # Signature section
    signer_name = template.get("signerName", "Director NEWME CLASS")
    signer_title = template.get("signerTitle", "Direktur")
    
    # Signature image
    signature_url = template.get("signatureUrl")
    if signature_url:
        try:
            sig_path = Path(f"/app/frontend/public{signature_url}")
            if sig_path.exists():
                c.drawImage(str(sig_path), page_width/2 - 50, 120, width=100, height=50, preserveAspectRatio=True)
        except:
            pass
    
    # Signature line
    c.setStrokeColorRGB(*text_rgb)
    c.setLineWidth(1)
    c.line(page_width/2 - 80, 115, page_width/2 + 80, 115)
    
    # Signer info
    c.setFillColorRGB(*text_rgb)
    c.setFont("Helvetica-Bold", 14)
    c.drawCentredString(page_width/2, 95, signer_name)
    c.setFont("Helvetica", 12)
    c.drawCentredString(page_width/2, 75, signer_title)
    
    c.save()
    buffer.seek(0)
    return buffer


@router.get("/download/{certificate_number}")
async def download_certificate(certificate_number: str):
    """
    Download certificate as PDF (public)
    """
    try:
        certificate = await db.issued_certificates.find_one({"certificateNumber": certificate_number})
        
        if not certificate:
            raise HTTPException(status_code=404, detail="Certificate not found")
        
        # Get template
        template = await db.certificate_templates.find_one()
        if not template:
            template = {
                "titleText": "SERTIFIKAT",
                "subtitleText": "Diberikan kepada",
                "completionText": "Telah berhasil menyelesaikan",
                "signerName": "Director NEWME CLASS",
                "signerTitle": "Direktur",
                "textColor": "#000000",
                "accentColor": "#FFD700"
            }
        
        # Generate PDF
        pdf_buffer = generate_certificate_pdf(certificate, template)
        
        return StreamingResponse(
            pdf_buffer,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename=certificate_{certificate_number}.pdf"
            }
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")
