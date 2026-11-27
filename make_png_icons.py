import zlib
import struct
import math

def create_png(width, height, filename):
    # Generates a PNG with a deep navy background (#080f24), teal shield and moon
    # 0: filter byte per scanline
    raw_data = bytearray()
    
    cx, cy = width / 2.0, height / 2.0
    r_shield = width * 0.38
    
    for y in range(height):
        raw_data.append(0) # Filter byte 0 (None)
        ny = (y - cy) / (height / 2.0)
        for x in range(width):
            nx = (x - cx) / (width / 2.0)
            dist = math.sqrt(nx*nx + ny*ny)
            
            # Base dark navy
            r, g, b = 8, 15, 36
            
            # Subtle outer circle
            if dist < 0.92:
                r, g, b = 12, 23, 53
                
            # Shield approximation
            in_shield = False
            if -0.6 <= nx <= 0.6 and -0.65 <= ny <= 0.65:
                # Top triangle or bottom taper
                if ny < -0.3:
                    # top ridge
                    if abs(nx) < 0.55:
                        in_shield = True
                else:
                    # taper to point at (0, 0.65)
                    width_at_y = 0.55 * (1.0 - max(0.0, (ny + 0.3) / 0.95))
                    if abs(nx) <= width_at_y:
                        in_shield = True
            
            if in_shield:
                # Teal gradient
                t = (ny + 0.65) / 1.3
                r = int(45 * (1 - t) + 13 * t)
                g = int(212 * (1 - t) + 148 * t)
                b = int(191 * (1 - t) + 136 * t)
                
                # Safe crescent moon inside
                dx = nx - 0.05
                dy = ny + 0.1
                d_moon1 = math.sqrt(dx*dx + dy*dy)
                dx2 = nx - 0.14
                dy2 = ny + 0.05
                d_moon2 = math.sqrt(dx2*dx2 + dy2*dy2)
                if d_moon1 < 0.22 and d_moon2 > 0.17:
                    r, g, b = 248, 250, 252 # white moon
                
                # Checkmark circle
                dc = math.sqrt(nx*nx + (ny - 0.28)*(ny - 0.28))
                if dc < 0.1:
                    r, g, b = 8, 15, 36 # dark circle
                elif dc < 0.12:
                    r, g, b = 56, 189, 248 # light blue ring
                    
            raw_data.extend([r, g, b])

    compressed = zlib.compress(bytes(raw_data), 9)
    
    # PNG structure
    png = bytearray()
    png.extend(b'\x89PNG\r\n\x1a\n') # Header
    
    # IHDR
    ihdr_data = struct.pack('>IIBBBBB', width, height, 8, 2, 0, 0, 0)
    ihdr_crc = struct.pack('>I', zlib.crc32(b'IHDR' + ihdr_data) & 0xffffffff)
    png.extend(struct.pack('>I', len(ihdr_data)))
    png.extend(b'IHDR')
    png.extend(ihdr_data)
    png.extend(ihdr_crc)
    
    # IDAT
    idat_crc = struct.pack('>I', zlib.crc32(b'IDAT' + compressed) & 0xffffffff)
    png.extend(struct.pack('>I', len(compressed)))
    png.extend(b'IDAT')
    png.extend(compressed)
    png.extend(idat_crc)
    
    # IEND
    iend_crc = struct.pack('>I', zlib.crc32(b'IEND') & 0xffffffff)
    png.extend(struct.pack('>I', 0))
    png.extend(b'IEND')
    png.extend(iend_crc)
    
    with open(filename, 'wb') as f:
        f.write(png)
    print(f"Created {filename} ({width}x{height})")

create_png(192, 192, r'C:\Users\dhana\.gemini\antigravity\scratch\safer-nights\icon-192.png')
create_png(512, 512, r'C:\Users\dhana\.gemini\antigravity\scratch\safer-nights\icon-512.png')
